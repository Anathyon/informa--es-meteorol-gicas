import { fireEvent, render, screen } from '@testing-library/react';
import VoiceSearchModal from './VoiceSearchModal';

describe('VoiceSearchModal', () => {
    const defaultProps = {
        show: true,
        onHide: jest.fn(),
        transcript: '',
        isListening: true,
        error: null,
        onRetry: jest.fn(),
    };

    beforeEach(() => jest.clearAllMocks());

    it('mostra "Ouvindo..." e a orientação enquanto escuta', () => {
        render(<VoiceSearchModal {...defaultProps} />);
        expect(screen.getByText('Ouvindo...')).toBeInTheDocument();
        expect(screen.getByText(/Fale o local que deseja pesquisar/)).toBeInTheDocument();
    });

    it('mostra o que foi ouvido', () => {
        render(<VoiceSearchModal {...defaultProps} transcript="São Paulo" />);
        expect(screen.getByText('"São Paulo"')).toBeInTheDocument();
    });

    it('mostra o erro e oferece tentar novamente', () => {
        render(<VoiceSearchModal {...defaultProps} isListening={false} error="Permissão negada" />);
        expect(screen.getByRole('alert')).toHaveTextContent('Permissão negada');
        fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/ }));
        expect(defaultProps.onRetry).toHaveBeenCalled();
    });

    it('chama onHide ao cancelar', () => {
        render(<VoiceSearchModal {...defaultProps} />);
        fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        expect(defaultProps.onHide).toHaveBeenCalled();
    });
});
