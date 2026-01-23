import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { appointmentSchema } from '../../../schemas/appointment';
import BookingForm from '../BookingForm';

vi.mock('../../../schemas/appointment', () => ({
  appointmentSchema: {
    parse: vi.fn(),
  },
}));

const mockedAxios = vi.mocked(axios, true);
const mockedAppointmentSchema = vi.mocked(appointmentSchema, true);

describe('BookingForm', () => {
  beforeEach(() => {
    mockedAxios.get.mockResolvedValue({ data: [] });
    mockedAxios.post.mockResolvedValue({ data: {} });
    mockedAppointmentSchema.parse.mockImplementation((value) => value as any);
  });

  it('submits new appointment', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const initialDate = new Date('2026-01-10T00:00:00');

    render(
      <BookingForm
        initialDate={initialDate}
        initialTime="10:00"
        onSuccess={onSuccess}
      />
    );

    await user.type(screen.getByPlaceholderText('form.firstNamePlaceholder'), 'Anna');
    await user.type(screen.getByPlaceholderText('form.lastNamePlaceholder'), 'Kowalska');
    await user.type(screen.getByPlaceholderText('email@example.com'), 'anna@example.com');
    await user.type(screen.getByPlaceholderText('form.phoneNumberPlaceholder'), '555123123');
    await user.type(screen.getByPlaceholderText('form.notesPlaceholder'), 'Uwagi');

    const form = document.querySelector('form');
    if (!form) {
      throw new Error('BookingForm form element not found');
    }
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockedAppointmentSchema.parse).toHaveBeenCalled();
      expect(mockedAxios.post).toHaveBeenCalledWith(
        '/api/appointments',
        expect.objectContaining({
          customerEmail: 'anna@example.com',
          firstName: 'Anna',
          lastName: 'Kowalska',
          phoneNumber: '555123123',
          notes: 'Uwagi',
        })
      );
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
