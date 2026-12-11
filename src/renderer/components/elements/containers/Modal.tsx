/*
Copyright (c) 2026 Steve Dwire

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, version 3.
*/

import { getCurrentFocusKey, setFocus } from '@noriginmedia/norigin-spatial-navigation-core';
import { FocusContext } from '@noriginmedia/norigin-spatial-navigation-react';
import { Dialog } from 'radix-ui';
import React, { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useNavigationFocusable } from '../../../contexts/useNavigationFocusable';
import { Button } from '../buttons';

function isFocusable(element: HTMLElement): boolean {
  if (
    element.tabIndex < 0 ||
    element.hidden ||
    element.matches(':disabled') ||
    element.getAttribute('aria-hidden') === 'true' ||
    element.closest('[inert]')
  ) {
    return false;
  }

  let ancestor: HTMLElement | null = element;
  while (ancestor) {
    const style = window.getComputedStyle(ancestor);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
    ancestor = ancestor.parentElement;
  }

  return true;
}

function getFocusableElements(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];

  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]',
    ),
  ).filter(isFocusable);
}

export interface ModalProps {
  isOpen: boolean;
  title: React.ReactNode;
  description?: string;
  children?: React.ReactNode;
  leftActions?: React.ReactNode;
  rightActions?: React.ReactNode;
  showCloseButton?: boolean;
  onCancel: () => void;
}

export function Modal({
  isOpen,
  title,
  description,
  children,
  leftActions,
  rightActions,
  showCloseButton = true,
  onCancel,
}: ModalProps): React.ReactElement | null {
  const { t } = useTranslation('common');
  const dialogRef = useRef<HTMLElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const previousFocusKey = useRef<string | null>(null);
  const {
    ref: navigationRef,
    focusKey,
    focusSelf,
  } = useNavigationFocusable<HTMLElement>({
    trackChildren: true,
  });
  const setDialogRef = useCallback(
    (element: HTMLElement | null) => {
      dialogRef.current = element;
      navigationRef(element);
    },
    [navigationRef],
  );
  const handleOpenAutoFocus = useCallback(
    (event: Event): void => {
      event.preventDefault();
      previousActiveElement.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      previousFocusKey.current = getCurrentFocusKey() ?? null;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const explicitTarget = dialog.querySelector<HTMLElement>('[autofocus]');
      const actionTarget = getFocusableElements(actionsRef.current)[0];
      const closeTarget = dialog.querySelector<HTMLElement>('.modal__close');
      const target =
        (explicitTarget && isFocusable(explicitTarget) && explicitTarget) ||
        actionTarget ||
        (closeTarget && isFocusable(closeTarget) && closeTarget) ||
        dialog;

      focusSelf();
      target.focus({ preventScroll: true });
    },
    [focusSelf],
  );
  const handleCloseAutoFocus = useCallback((event: Event): void => {
    event.preventDefault();

    const opener = previousActiveElement.current;
    if (opener?.isConnected && !opener.closest('[inert]')) {
      opener.focus({ preventScroll: true });
    }
    if (previousFocusKey.current) {
      setFocus(previousFocusKey.current);
    }

    previousActiveElement.current = null;
    previousFocusKey.current = null;
  }, []);

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop" data-testid="modal-backdrop" />
        <FocusContext.Provider value={focusKey}>
          <Dialog.Content
            ref={setDialogRef}
            className="modal"
            aria-modal="true"
            data-testid="modal"
            tabIndex={-1}
            onOpenAutoFocus={handleOpenAutoFocus}
            onCloseAutoFocus={handleCloseAutoFocus}
          >
            <Dialog.Title className="modal__title">{title}</Dialog.Title>
            {showCloseButton && (
              <Button
                className="modal__close"
                variant="secondary"
                testId="modal-close"
                aria-label={t('button.close')}
                onClick={onCancel}
              >
                <span aria-hidden="true">×</span>
              </Button>
            )}
            {description && (
              <Dialog.Description className="modal__description">
                {description}
              </Dialog.Description>
            )}
            {children !== undefined && (
              <div className="modal__content" data-testid="modal-content">
                {children}
              </div>
            )}
            {(leftActions !== undefined || rightActions !== undefined) && (
              <div ref={actionsRef} className="modal__actions">
                {leftActions !== undefined && (
                  <div className="modal__actions-left" data-testid="modal-actions-left">
                    {leftActions}
                  </div>
                )}
                {rightActions !== undefined && (
                  <div className="modal__actions-right" data-testid="modal-actions-right">
                    {rightActions}
                  </div>
                )}
              </div>
            )}
          </Dialog.Content>
        </FocusContext.Provider>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
