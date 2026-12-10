import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/** Captura erros de renderização e mostra uma tela amigável (sem expor detalhes técnicos). */
class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <section className="page-section empty-state">
        <p className="eyebrow">M³ / algo saiu do esperado</p>
        <h2>Não foi possível exibir esta página.</h2>
        <p>Recarregue a página. Se o problema continuar, fale com o suporte.</p>
        <button className="button button-primary" onClick={() => window.location.assign("/")}>
          Voltar para a loja
        </button>
      </section>
    );
  }
}

export default ErrorBoundary;
