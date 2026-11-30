import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '@/app/login/page';
import RegisterPage from '@/app/register/page';

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

const loginMock = vi.fn();
const registerMock = vi.fn();
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    login: loginMock,
    register: registerMock,
  }),
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
  },
}));

describe('Auth Forms Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays server error on login when authentication fails', async () => {
    loginMock.mockRejectedValueOnce(new Error('Invalid credentials'));
    const { container } = render(<LoginPage />);

    const inputs = container.querySelectorAll('input');
    fireEvent.change(inputs[0], { target: { value: 'alice@quizzz.io' } });
    fireEvent.change(inputs[1], { target: { value: 'wrongpass' } });
    fireEvent.submit(container.querySelector('form'));

    await waitFor(() => {
      expect(screen.getAllByText(/invalid credentials/i).length).toBeGreaterThan(0);
    });
    expect(loginMock).toHaveBeenCalledWith('alice@quizzz.io', 'wrongpass');
  });

  it('shows validation error on register when passwords do not match or are too short', () => {
    const { container } = render(<RegisterPage />);
    const inputs = container.querySelectorAll('input');

    fireEvent.change(inputs[0], { target: { value: 'alice' } });
    fireEvent.change(inputs[1], { target: { value: 'alice@quizzz.io' } });
    fireEvent.change(inputs[2], { target: { value: '123456' } });
    fireEvent.change(inputs[3], { target: { value: '654321' } });
    fireEvent.submit(container.querySelector('form'));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();

    fireEvent.change(inputs[2], { target: { value: '123' } });
    fireEvent.change(inputs[3], { target: { value: '123' } });
    fireEvent.submit(container.querySelector('form'));

    expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });
});
