import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App Smoke Test', () => {
  it('renders the main viewer title', () => {
    render(<App />);
    expect(screen.getByText('Medical 3D Viewer')).toBeTruthy();
  });

  it('shows the drop zone prompt initially', () => {
    render(<App />);
    expect(screen.getByText('Drag & Drop a CT Scan to Start')).toBeTruthy();
  });
});
