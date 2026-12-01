import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Informa quando o elemento chega perto da área visível (uma única vez).
 * Serve para só carregar componentes pesados (mapa, gráfico) quando o usuário rola até eles.
 * Sem suporte a IntersectionObserver (ou em testes), considera o elemento sempre visível.
 */
export function useInView<T extends Element>(rootMargin = '300px'): [RefObject<T | null>, boolean] {
    const ref = useRef<T | null>(null);
    const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');

    useEffect(() => {
        const element = ref.current;
        if (inView || !element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { rootMargin },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [inView, rootMargin]);

    return [ref, inView];
}
