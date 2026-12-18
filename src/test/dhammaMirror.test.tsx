import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { detectCrisisLanguage } from '@/content/crisisResources';
import { allFlows } from '@/content/staticFlows';
import Mirror from '@/pages/Mirror';

describe('Dhamma Mirror crisis language detection', () => {
  it('detects explicit self-harm and suicide language', () => {
    expect(detectCrisisLanguage('I want to kill myself tonight')).toBe(true);
    expect(detectCrisisLanguage('having thoughts of self-harm')).toBe(true);
    expect(detectCrisisLanguage("I don't want to live anymore")).toBe(true);
  });

  it('does not false-positive on everyday emotional reflections', () => {
    expect(detectCrisisLanguage('I am furious about an email from my boss')).toBe(false);
    expect(detectCrisisLanguage('Feeling sad and grieving after a breakup')).toBe(false);
    expect(detectCrisisLanguage('Should I accept this job offer?')).toBe(false);
  });
});

describe('Dhamma Mirror static flows integrity', () => {
  it('contains no placeholder redirect strings and resolves every step transition', () => {
    for (const [flowId, flow] of Object.entries(allFlows)) {
      if (flowId === 'entry') continue;
      expect(flow.steps[flow.entryPoint], `Missing entryPoint in ${flowId}`).toBeDefined();
      for (const [stepId, step] of Object.entries(flow.steps)) {
        expect(step.content, `Placeholder in ${flowId}.${stepId}`).not.toContain('[Redirects to');
        if (typeof step.next === 'string' && step.next !== 'end') {
          expect(flow.steps[step.next], `Broken next "${step.next}" in ${flowId}.${stepId}`).toBeDefined();
        }
        if (step.options) {
          for (const opt of step.options) {
            if (opt.next !== 'end') {
              expect(flow.steps[opt.next], `Broken option next "${opt.next}" in ${flowId}.${stepId}`).toBeDefined();
            }
          }
        }
      }
    }
  });
});

describe('Dhamma Mirror interactive Mirror flows', () => {
  it('shows entry path choices on general entry and progresses through decision flow without looping', () => {
    render(
      <MemoryRouter initialEntries={['/mirror']}>
        <Mirror />
      </MemoryRouter>
    );

    const decisionBtn = screen.getByText("I'm about to make a decision");
    fireEvent.click(decisionBtn);

    // Decision flow auto-advances past intro message directly to 'body-check' options
    const calmOption = screen.getByText(/Calm, clear, grounded/i);
    expect(calmOption).toBeInTheDocument();
    fireEvent.click(calmOption);

    // Clicking calm auto-advances past 'grounded' message to 'decision-explore' input step
    expect(screen.getByText(/What's the decision you're facing/i)).toBeInTheDocument();

    const textarea = screen.getByPlaceholderText(/Write your response/i);
    fireEvent.change(textarea, { target: { value: 'Whether to resign from my job' } });
    fireEvent.click(screen.getByLabelText('Send message'));

    // Should advance to the next diagnostic step rather than looping a canned message
    expect(screen.queryByText(/Thank you for sharing that/i)).not.toBeInTheDocument();
  });

  it('surfaces inline crisis support with Lifeline 13 11 14 and Beyond Blue 1300 22 4636 when crisis language is entered', () => {
    render(
      <MemoryRouter initialEntries={['/mirror']}>
        <Mirror />
      </MemoryRouter>
    );

    const textarea = screen.getByPlaceholderText(/Write your response/i);
    fireEvent.change(textarea, { target: { value: 'I want to end my life' } });
    fireEvent.click(screen.getByLabelText('Send message'));

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert.textContent).toContain('13 11 14');
    expect(alert.textContent).toContain('1300 22 4636');
    expect(alert.textContent).toContain('000');
  });
});
