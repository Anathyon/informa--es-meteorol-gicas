import { fireEvent, render, screen } from '@testing-library/react';
import HistoryModal from './HistoryModal';

const history = [
    { name: 'Recife', country: 'BR', lat: -8, lon: -34 },
    { name: 'Lisboa', country: 'PT' },
];

const setup = (items = history) => {
    const props = { show: true, handleClose: jest.fn(), history: items, onClearHistory: jest.fn(), onSelect: jest.fn(), onRemove: jest.fn() };
    render(<HistoryModal {...props} />);
    return props;
};

describe('HistoryModal', () => {
    it('abre o local com UM clique (antes exigia duplo clique, impossível no celular)', () => {
        const props = setup();
        fireEvent.click(screen.getByRole('button', { name: /^Recife\s*BR$/ }));
        expect(props.onSelect).toHaveBeenCalledWith(history[0]);
    });

    it('remove um item específico', () => {
        const props = setup();
        fireEvent.click(screen.getByRole('button', { name: 'Remover Lisboa do histórico' }));
        expect(props.onRemove).toHaveBeenCalledWith(history[1]);
    });

    it('limpa tudo', () => {
        const props = setup();
        fireEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }));
        expect(props.onClearHistory).toHaveBeenCalled();
    });

    it('mostra estado vazio e desabilita "Limpar tudo"', () => {
        setup([]);
        expect(screen.getByText(/Nenhuma busca ainda/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Limpar tudo' })).toBeDisabled();
    });

    it('confirma a cópia do nome', async () => {
        Object.assign(navigator, { clipboard: { writeText: jest.fn().mockResolvedValue(undefined) } });
        setup();
        fireEvent.click(screen.getByRole('button', { name: 'Copiar Recife' }));
        expect(await screen.findByText('"Recife" copiado!')).toBeInTheDocument();
    });
});
