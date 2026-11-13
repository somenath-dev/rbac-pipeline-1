// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { BasePage } = require('../../pages/BasePage.js');

/**
 * Test Case: TC-TRN-003
 * Role: Receptionist
 * Type: POSITIVE
 * Execution: UI
 * Objective: Lookup trainer schedule to inform inquiring member at reception
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Open /trainers/roster (or Calendar page which shows trainer schedules)
 * 2. Check Trainer A schedule
 *
 * Expected Result:
 * Read-only time slot calendar displayed; no edit controls present.
 */
test.describe('TC-TRN-003: Receptionist - Lookup Trainer Schedule to Inform Inquiring Member', () => {
  test('TC-TRN-003: Receptionist can view trainer schedule in read-only mode with no edit controls', async ({ receptionistPage: page }) => {
    const basePage = new BasePage(page);

    // -----------------------------------------------------------------
    // Step 1: Open Calendar / Trainer Schedule page
    // -----------------------------------------------------------------
    await test.step('1. Navigate to Calendar page to lookup trainer schedule', async () => {
      // Receptionist has access to /calendar per RBAC matrix
      await basePage.navigate('/calendar');
      await basePage.waitForAppReady();
      await page.waitForTimeout(2000);

      // Verify Calendar page loaded successfully
      const calendarUrl = page.url();
      expect(calendarUrl).toMatch(/calendar/i);

      // Verify calendar view is rendered — look for calendar grid/container
      const calendarView = page.locator('.fc, .rbc-calendar, [class*="calendar"], [class*="Calendar"], [data-testid*="calendar"]').first()
        .or(page.locator('.MuiGrid-root, .MuiBox-root').filter({ hasText: /schedule|calendar|trainer/i }).first());

      await expect(calendarView).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Check Trainer A schedule (verify time slots are displayed)
    // -----------------------------------------------------------------
    await test.step('2. Verify trainer schedule / time slots are displayed', async () => {
      // Look for calendar events, time slots, or schedule entries
      const calendarEvents = page.locator(
        '.fc-event, .rbc-event, [class*="event"], [class*="Event"], ' +
        '[class*="session"], [class*="Session"], [class*="slot"], [class*="Slot"], ' +
        '.MuiCard-root, .MuiPaper-root'
      );

      // Calendar may have events or be empty — both are valid for a read-only view
      // The key assertion is that the calendar renders and displays time information
      const calendarGrid = page.locator(
        '.fc-timegrid, .fc-daygrid, .rbc-time-view, .rbc-month-view, ' +
        '[class*="calendar-grid"], [class*="time-grid"], ' +
        'table, [role="grid"], [class*="schedule"]'
      ).first();

      // At minimum, verify the calendar container or schedule grid is present
      const isCalendarGridVisible = await calendarGrid.isVisible({ timeout: 5000 }).catch(() => false);
      const hasEvents = await calendarEvents.first().isVisible({ timeout: 5000 }).catch(() => false);

      // Either the calendar grid is shown OR there are schedule entries
      expect(
        isCalendarGridVisible || hasEvents,
        'Calendar grid or schedule entries should be visible to receptionist'
      ).toBeTruthy();
    });

    // -----------------------------------------------------------------
    // Expected Result: Read-only view — no edit controls present
    // -----------------------------------------------------------------
    await test.step('Verify: Read-only display — no edit controls (Add/Edit/Delete) present', async () => {
      // Assert no "Add Event" button is visible for receptionist
      const addEventBtn = page.getByRole('button', { name: /add event/i })
        .or(page.locator('button[aria-label*="add" i][aria-label*="event" i]'))
        .or(page.getByRole('button', { name: /create event/i }))
        .or(page.getByRole('button', { name: /new event/i }));
      await expect(addEventBtn).toBeHidden({ timeout: 5000 });

      // Assert no "Edit" button for calendar events
      const editEventBtn = page.getByRole('button', { name: /edit event/i })
        .or(page.locator('button[aria-label*="edit" i][aria-label*="event" i]'))
        .or(page.getByRole('button', { name: /edit session/i }));
      await expect(editEventBtn).toBeHidden({ timeout: 5000 });

      // Assert no "Delete Event" button
      const deleteEventBtn = page.getByRole('button', { name: /delete event/i })
        .or(page.locator('button[aria-label*="delete" i][aria-label*="event" i]'))
        .or(page.getByRole('button', { name: /remove event/i }));
      await expect(deleteEventBtn).toBeHidden({ timeout: 5000 });

      // Assert no drag-and-drop handles / resize handles (if present)
      const dragHandles = page.locator(
        '.fc-event-resizer, .rbc-addons-dnd-resize-ns-anchor, ' +
        '[class*="drag-handle"], [class*="resize-handle"]'
      );
      const dragHandleCount = await dragHandles.count();
      expect(dragHandleCount, 'No drag/resize handles should exist for read-only view').toBe(0);

      // Assert no floating action button (FAB) for adding events
      const fab = page.locator('button.MuiFab-root, [class*="fab"]')
        .filter({ hasText: /add|create|new|\+/i });
      await expect(fab).toBeHidden({ timeout: 3000 });
    });
  });
});

