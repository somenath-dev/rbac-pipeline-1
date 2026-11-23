// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { BasePage } = require('../../../pages/BasePage.js');

/**
 * Trainer Schedule Inquiry Suite.
 * Covers:
 * - TC-TRN-003: Receptionist can view trainer schedule in read-only mode with no edit controls
 */
test.describe('Trainer Schedule Suite', () => {
  test(
    'TC-TRN-003: Receptionist can view trainer schedule in read-only mode with no edit controls',
    { tag: ['@TC-TRN-003', '@receptionist', '@trainer-schedule'] },
    async ({ receptionistPage: page }) => {
      const basePage = new BasePage(page);

      await test.step('1. Navigate to Calendar page to lookup trainer schedule', async () => {
        await basePage.navigate('/calendar');
        await basePage.waitForAppReady();
        await page.waitForTimeout(2000);

        const calendarUrl = page.url();
        expect(calendarUrl).toMatch(/calendar/i);

        const calendarView = page.locator('.fc, .rbc-calendar, [class*="calendar"], [class*="Calendar"], [data-testid*="calendar"]').first()
          .or(page.locator('.MuiGrid-root, .MuiBox-root').filter({ hasText: /schedule|calendar|trainer/i }).first());

        await expect(calendarView).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Verify trainer schedule / time slots are displayed', async () => {
        const calendarEvents = page.locator(
          '.fc-event, .rbc-event, [class*="event"], [class*="Event"], ' +
          '[class*="session"], [class*="Session"], [class*="slot"], [class*="Slot"], ' +
          '.MuiCard-root, .MuiPaper-root'
        );

        const calendarGrid = page.locator(
          '.fc-timegrid, .fc-daygrid, .rbc-time-view, .rbc-month-view, ' +
          '[class*="calendar-grid"], [class*="time-grid"], ' +
          'table, [role="grid"], [class*="schedule"]'
        ).first();

        const isCalendarGridVisible = await calendarGrid.isVisible({ timeout: 5000 }).catch(() => false);
        const hasEvents = await calendarEvents.first().isVisible({ timeout: 5000 }).catch(() => false);

        expect(
          isCalendarGridVisible || hasEvents,
          'Calendar grid or schedule entries should be visible to receptionist'
        ).toBeTruthy();
      });

      await test.step('Verify: Read-only display — no edit controls (Add/Edit/Delete) present', async () => {
        const addEventBtn = page.getByRole('button', { name: /add event/i })
          .or(page.locator('button[aria-label*="add" i][aria-label*="event" i]'))
          .or(page.getByRole('button', { name: /create event/i }))
          .or(page.getByRole('button', { name: /new event/i }));
        await expect(addEventBtn).toBeHidden({ timeout: 5000 });

        const editEventBtn = page.getByRole('button', { name: /edit event/i })
          .or(page.locator('button[aria-label*="edit" i][aria-label*="event" i]'))
          .or(page.getByRole('button', { name: /edit session/i }));
        await expect(editEventBtn).toBeHidden({ timeout: 5000 });

        const deleteEventBtn = page.getByRole('button', { name: /delete event/i })
          .or(page.locator('button[aria-label*="delete" i][aria-label*="event" i]'))
          .or(page.getByRole('button', { name: /remove event/i }));
        await expect(deleteEventBtn).toBeHidden({ timeout: 5000 });

        const dragHandles = page.locator(
          '.fc-event-resizer, .rbc-addons-dnd-resize-ns-anchor, ' +
          '[class*="drag-handle"], [class*="resize-handle"]'
        );
        const dragHandleCount = await dragHandles.count();
        expect(dragHandleCount, 'No drag/resize handles should exist for read-only view').toBe(0);

        const fab = page.locator('button.MuiFab-root, [class*="fab"]')
          .filter({ hasText: /add|create|new|\+/i });
        await expect(fab).toBeHidden({ timeout: 3000 });
      });
    }
  );
});
