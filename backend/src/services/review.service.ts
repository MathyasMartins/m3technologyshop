import { OrderFulfillmentStatus, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import type { z } from "zod";
import type { createReviewSchema } from "../validators/index.js";

type CreateReviewInput = z.infer<typeof createReviewSchema>;

export class ReviewServiceError extends Error {
  constructor(
    public readonly statusCode: 403 | 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = "ReviewServiceError";
  }
}

const verifiedFulfillmentStatuses: OrderFulfillmentStatus[] = [OrderFulfillmentStatus.DELIVERED];

export async function listProductReviews(productId: string) {
  const reviews = await prisma.review.findMany({
    where: { productId, isApproved: true },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  const verifiedReviews = await prisma.orderItem.findMany({
    where: {
      productId,
      order: {
        paymentStatus: "APPROVED",
        fulfillmentStatus: { in: verifiedFulfillmentStatuses },
        userId: { in: reviews.map((review) => review.userId) },
      },
    },
    include: { order: { select: { userId: true } } },
    distinct: ["orderId"],
  });

  const verifiedUserIds = new Set(verifiedReviews.map((item) => item.order.userId));

  return reviews.map((review) => ({
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    user: review.user,
    verifiedPurchase: verifiedUserIds.has(review.userId),
  }));
}

export async function createProductReview(
  productId: string,
  userId: string,
  input: CreateReviewInput,
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, isActive: true },
  });

  if (!product || !product.isActive) {
    throw new ReviewServiceError(404, "Produto não encontrado.");
  }

  const existingReview = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true },
  });

  if (existingReview) {
    throw new ReviewServiceError(409, "Você já avaliou este produto.");
  }

  const qualifyingOrder = await prisma.order.findFirst({
    where: {
      userId,
      paymentStatus: "APPROVED",
      fulfillmentStatus: { in: verifiedFulfillmentStatuses },
      items: { some: { productId } },
    },
    select: { id: true },
  });

  if (!qualifyingOrder) {
    throw new ReviewServiceError(
      403,
      "Você só pode avaliar produtos que adquiriu e recebeu em sua conta.",
    );
  }

  try {
    return await prisma.review.create({
      data: {
        userId,
        productId,
        rating: input.rating,
        comment: input.comment,
        isApproved: true,
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ReviewServiceError(409, "Você já avaliou este produto.");
    }
    throw error;
  }
}
