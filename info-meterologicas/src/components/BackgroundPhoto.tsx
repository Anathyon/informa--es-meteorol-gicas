import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface BackgroundPhotoProps {
    url: string | null;
}

/**
 * Foto de fundo da cidade. A nova imagem é pré-carregada e só então aparece, em
 * fade cruzado com a anterior — sem o "pulo" de quando o fundo trocava ao terminar de baixar.
 */
const BackgroundPhoto: React.FC<BackgroundPhotoProps> = ({ url }) => {
    // Última foto já carregada: continua visível enquanto a próxima baixa.
    const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!url) return;
        let cancelled = false;
        const image = new Image();
        image.onload = () => {
            if (!cancelled) setLoadedUrl(url);
        };
        image.src = url;
        return () => {
            cancelled = true;
            image.onload = null;
        };
    }, [url]);

    const shown = url ? loadedUrl : null;

    return (
        <AnimatePresence>
            {shown && (
                <motion.div
                    key={shown}
                    className="photo"
                    style={{ backgroundImage: `url("${shown}")` }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: 'easeInOut' }}
                    aria-hidden="true"
                />
            )}
        </AnimatePresence>
    );
};

export default BackgroundPhoto;
