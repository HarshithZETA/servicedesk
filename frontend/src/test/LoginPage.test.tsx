import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { LoginPage } from '../pages/LoginPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: vi.fn().mockResolvedValue(undefined),
    user: null,
    loading: false,
  }),
}));

describe('LoginPage', () => {
  it('renders login form and populates seed demo credentials', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Sign in to your workspace')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));

    expect(screen.getByLabelText('Work Email')).toHaveValue('admin@nexdesk.io');
    expect(screen.getByLabelText('Password')).toHaveValue('Admin@123');
  });
});
