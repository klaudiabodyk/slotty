import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ScheduleWarnings from '../ScheduleWarnings';

describe('ScheduleWarnings', () => {
  it('renders nothing when no warnings', () => {
    const { container } = render(<ScheduleWarnings warnings={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders warnings list', () => {
    render(<ScheduleWarnings warnings={['Problem 1', 'Problem 2']} />);
    expect(screen.getByText('Problem 1')).toBeInTheDocument();
    expect(screen.getByText('Problem 2')).toBeInTheDocument();
  });
});
