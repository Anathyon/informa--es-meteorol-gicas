import { fireEvent, render, screen } from '@testing-library/react';
import ConfigModal from './ConfigModal';
import { useWeatherStore } from '../store/weatherStore';

const initialState = useWeatherStore.getState();

beforeEach(() => {
    localStorage.clear();
    useWeatherStore.setState(initialState, true);
});

describe('ConfigModal', () => {
    it('troca o tema escolhido', () => {
        render(<ConfigModal show handleClose={jest.fn()} />);
        expect(screen.getByRole('radio', { name: 'Automático' })).toBeChecked();

        fireEvent.click(screen.getByRole('radio', { name: 'Noite' }));
        expect(useWeatherStore.getState().theme).toBe('noite');
        expect(screen.getByRole('radio', { name: 'Noite' })).toBeChecked();
    });

    it('liga e desliga a atualização automática pelo rótulo associado ao controle', () => {
        render(<ConfigModal show handleClose={jest.fn()} />);
        const toggle = screen.getByRole('switch', { name: /Atualização automática/ });
        expect(toggle).toBeChecked();

        fireEvent.click(toggle);
        expect(useWeatherStore.getState().isAutoUpdateEnabled).toBe(false);
    });

    it('fecha pelo botão', () => {
        const handleClose = jest.fn();
        render(<ConfigModal show handleClose={handleClose} />);
        fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
        expect(handleClose).toHaveBeenCalled();
    });
});
