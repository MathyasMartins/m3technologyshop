import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { conflict, notFound } from "../lib/errors.js";
import type { productInputSchema, productQuerySchema, productUpdateSchema } from "../validators/index.js";

const productInclude = {
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
  categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
} satisfies Prisma.ProductInclude;

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

// ---------- Público ----------
export async function listProducts(query: z.infer<typeof productQuerySchema>) {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
    ...(query.featured ? { isFeatured: query.featured === "true" } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { sku: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.category
      ? { categories: { some: { category: { OR: [{ slug: query.category }, { name: query.category }] } } } }
      : {}),
  };

  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: query.limit,
      skip: query.offset,
    }),
    prisma.product.count({ where }),
  ]);
  return { products, total };
}

/** Aceita o id ou o slug do produto. */
export async function getProduct(idOrSlug: string) {
  const product = await prisma.product.findFirst({
    where: { isActive: true, OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: productInclude,
  });
  if (!product) throw notFound("Produto não encontrado.");
  return product;
}

export function listCategories() {
  return prisma.category.findMany({
    where: { isActive: true, products: { some: { product: { isActive: true } } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

// ---------- Administração ----------
export function adminListProducts() {
  return prisma.product.findMany({ include: productInclude, orderBy: { createdAt: "desc" } });
}

async function upsertCategory(tx: Prisma.TransactionClient, name: string) {
  const slug = slugify(name);
  return tx.category.upsert({ where: { slug }, update: { isActive: true }, create: { name, slug } });
}

function handleUniqueError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const fields = String((error.meta?.target as string[] | undefined)?.join(", ") ?? "");
    throw conflict(fields.includes("sku") ? "Já existe um produto com este SKU." : "Já existe um produto com este slug.");
  }
  throw error;
}

export async function createProduct(input: z.infer<typeof productInputSchema>) {
  const { category, imageUrls, slug, ...data } = input;
  try {
    return await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          ...data,
          slug: slug || slugify(input.name),
          images: { create: imageUrls.map((url, index) => ({ url, sortOrder: index, isPrimary: index === 0, altText: input.name })) },
        },
      });
      if (category) {
        const record = await upsertCategory(tx, category);
        await tx.productCategory.create({ data: { productId: product.id, categoryId: record.id } });
      }
      return tx.product.findUniqueOrThrow({ where: { id: product.id }, include: productInclude });
    });
  } catch (error) {
    handleUniqueError(error);
  }
}

export async function updateProduct(id: string, input: z.infer<typeof productUpdateSchema>) {
  const { category, imageUrls, ...data } = input;
  try {
    return await prisma.$transaction(async (tx) => {
      const exists = await tx.product.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw notFound("Produto não encontrado.");

      await tx.product.update({ where: { id }, data });

      if (imageUrls) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({
          data: imageUrls.map((url, index) => ({ productId: id, url, sortOrder: index, isPrimary: index === 0 })),
        });
      }

      if (category !== undefined) {
        await tx.productCategory.deleteMany({ where: { productId: id } });
        if (category) {
          const record = await upsertCategory(tx, category);
          await tx.productCategory.create({ data: { productId: id, categoryId: record.id } });
        }
      }

      return tx.product.findUniqueOrThrow({ where: { id }, include: productInclude });
    });
  } catch (error) {
    handleUniqueError(error);
  }
}
