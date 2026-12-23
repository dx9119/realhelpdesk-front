import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Modal, Tabs } from './ui';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Открыть
      </button>
      <Modal
        open={open}
        title="Тестовое окно"
        onClose={() => setOpen(false)}
        footer={
          <button type="button" onClick={() => setOpen(false)}>
            Сохранить
          </button>
        }
      >
        <input aria-label="Поле" />
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('focuses the dialog content and restores focus after closing', () => {
    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'Открыть' });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Тестовое окно' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.body.style.overflow).toBe('');
  });

  it('keeps Tab focus inside the dialog', () => {
    render(<ModalHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Открыть' }));
    const dialog = screen.getByRole('dialog');
    const buttons = dialog.querySelectorAll('button');
    const closeButton = buttons[0];
    const saveButton = screen.getByRole('button', { name: 'Сохранить' });

    saveButton.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);

    closeButton.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(saveButton);
  });

  it('closes when clicking the backdrop', () => {
    render(<ModalHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Открыть' }));
    const backdrop = screen.getByRole('dialog').parentElement!;
    fireEvent.mouseDown(backdrop);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

function TabsHarness({ onChange }: { onChange?: (id: string) => void }) {
  const [active, setActive] = useState('one');
  return (
    <Tabs
      items={[
        { id: 'one', label: 'Первый' },
        { id: 'two', label: 'Второй' },
        { id: 'three', label: 'Третий' },
      ]}
      active={active}
      onChange={(id) => {
        setActive(id);
        onChange?.(id);
      }}
    />
  );
}

describe('Tabs', () => {
  it('uses roving tabindex', () => {
    render(<TabsHarness />);
    expect(screen.getByRole('tab', { name: 'Первый' }).tabIndex).toBe(0);
    expect(screen.getByRole('tab', { name: 'Второй' }).tabIndex).toBe(-1);
  });

  it('navigates with arrow keys, Home and End', () => {
    const onChange = vi.fn();
    render(<TabsHarness onChange={onChange} />);
    const first = screen.getByRole('tab', { name: 'Первый' });
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('two');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Второй' }));

    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('three');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Третий' }));

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('one');

    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('one');
  });
});
