import { fireEvent, render, screen } from '@testing-library/react';
import SearchBar from './SearchBar';

const setup = (overrides = {}) => {
    const props = {
        value: 'Recife',
        onChange: jest.fn(),
        onSubmit: jest.fn(),
        onVoice: jest.fn(),
        onLocate: jest.fn(),
        onOpenHistory: jest.fn(),
        onOpenSettings: jest.fn(),
        locating: false,
        busy: false,
        validationMessage: null,
        suggestions: ['Recife', 'Natal'],
        ...overrides,
    };
    render(<SearchBar {...props} />);
    return props;
};

describe('SearchBar', () => {
    it('envia a busca pelo Enter/botão e notifica as mudanças do texto', () => {
        const props = setup();
        fireEvent.change(screen.getByRole('combobox', { name: /Pesquisar cidade/ }), { target: { value: 'Natal' } });
        expect(props.onChange).toHaveBeenCalledWith('Natal');

        fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
        expect(props.onSubmit).toHaveBeenCalledTimes(1);
    });

    it('aciona voz, localização, histórico e configurações', () => {
        const props = setup();
        fireEvent.click(screen.getByRole('button', { name: 'Pesquisar por voz' }));
        fireEvent.click(screen.getByRole('button', { name: /Minha localização/ }));
        fireEvent.click(screen.getByRole('button', { name: /Histórico/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Configurações' }));
        expect(props.onVoice).toHaveBeenCalled();
        expect(props.onLocate).toHaveBeenCalled();
        expect(props.onOpenHistory).toHaveBeenCalled();
        expect(props.onOpenSettings).toHaveBeenCalled();
    });

    it('indica que está localizando e impede cliques repetidos', () => {
        setup({ locating: true });
        const button = screen.getByRole('button', { name: /Localizando/ });
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('associa a mensagem de validação ao campo (acessibilidade)', () => {
        setup({ validationMessage: 'Digite o nome de uma cidade ou local.' });
        const input = screen.getByRole('combobox');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('Digite o nome');
        expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    });
});
