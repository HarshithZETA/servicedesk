import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/Badges';

describe('ITSM Badges', () => {
  it('renders formatted status, priority, and ticket type badges', () => {
    render(
      <div>
        <StatusBadge status="IN_PROGRESS" />
        <PriorityBadge priority="CRITICAL" />
        <TypeBadge type="CHANGE_REQUEST" />
      </div>
    );
    expect(screen.getByText('IN PROGRESS')).toBeInTheDocument();
    expect(screen.getByText('CRITICAL')).toBeInTheDocument();
    expect(screen.getByText('CHANGE REQUEST')).toBeInTheDocument();
  });
});
