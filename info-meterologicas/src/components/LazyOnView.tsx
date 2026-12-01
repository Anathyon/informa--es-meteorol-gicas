import React, { Component, Suspense } from 'react';
import { useInView } from '../hooks/useInView';

interface LazyOnViewProps {
    /** Exibido enquanto o conteúdo não chegou perto da tela ou ainda está carregando. */
    fallback: React.ReactNode;
    children: React.ReactNode;
}

interface BoundaryState {
    failed: boolean;
}

/**
 * Se o código do bloco não puder ser baixado (sem internet, ou arquivo removido por um
 * deploy novo), mostra só este card com a opção de recarregar — em vez de derrubar a tela inteira.
 */
class ChunkBoundary extends Component<{ children: React.ReactNode }, BoundaryState> {
    state: BoundaryState = { failed: false };

    static getDerivedStateFromError(): BoundaryState {
        return { failed: true };
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <section className="panel chunk-error" role="alert">
                <p className="panel__empty">Não foi possível carregar este bloco.</p>
                <button type="button" className="btn-glass" onClick={() => window.location.reload()}>
                    Recarregar a página
                </button>
            </section>
        );
    }
}

/**
 * Só monta (e portanto só baixa o código de) componentes pesados, como o mapa e o gráfico,
 * quando o usuário rola até perto deles.
 */
const LazyOnView: React.FC<LazyOnViewProps> = ({ fallback, children }) => {
    const [ref, inView] = useInView<HTMLDivElement>();

    return (
        <div ref={ref} className="lazy">
            {inView ? (
                <ChunkBoundary>
                    <Suspense fallback={fallback}>{children}</Suspense>
                </ChunkBoundary>
            ) : (
                fallback
            )}
        </div>
    );
};

export default LazyOnView;
