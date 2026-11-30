import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ClassroomsHubPage from '@/app/classrooms/page';

const { mockInstitutionAPI, mockClassroomAPI } = vi.hoisted(() => ({
  mockInstitutionAPI: {
    list: vi.fn(),
    create: vi.fn(),
    acceptInvitation: vi.fn(),
  },
  mockClassroomAPI: {
    listByInstitution: vi.fn(),
    join: vi.fn(),
  },
}));

vi.mock('@/lib/api', () => ({
  institutionAPI: mockInstitutionAPI,
  classroomAPI: mockClassroomAPI,
}));

let authState = { isAuthenticated: true, loading: false };
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
  },
}));

describe('ClassroomsHubPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState = { isAuthenticated: true, loading: false };
    mockInstitutionAPI.list.mockResolvedValue({
      data: [{ _id: 'inst1', name: 'Quizzz High', myRole: 'student' }],
    });
    mockClassroomAPI.listByInstitution.mockResolvedValue({
      data: [{ _id: 'cls1', name: 'CS-101', academicYear: '2026' }],
    });
  });

  it('renders institutions and classrooms for authenticated user', async () => {
    render(<ClassroomsHubPage />);

    await waitFor(() => {
      expect(screen.getByText('Quizzz High')).toBeInTheDocument();
      expect(screen.getByText('CS-101')).toBeInTheDocument();
    });
  });

  it('validates class join code and calls classroomAPI.join on submit', async () => {
    mockClassroomAPI.join.mockResolvedValueOnce({
      message: '[OK] Enrolled in classroom.',
      data: { classroom: { institution: 'inst1' } },
    });

    render(<ClassroomsHubPage />);
    await waitFor(() => expect(screen.getByText('Quizzz High')).toBeInTheDocument());

    const joinInput = screen.getByPlaceholderText('e.g. AB12CD34');
    fireEvent.change(joinInput, { target: { value: 'AB' } });
    fireEvent.submit(joinInput.closest('form'));
    expect(screen.getByText(/valid classroom join code/i)).toBeInTheDocument();
    expect(mockClassroomAPI.join).not.toHaveBeenCalled();

    fireEvent.change(joinInput, { target: { value: 'AB12CD34' } });
    fireEvent.submit(joinInput.closest('form'));

    await waitFor(() => {
      expect(mockClassroomAPI.join).toHaveBeenCalledWith('AB12CD34');
    });
  });
});
