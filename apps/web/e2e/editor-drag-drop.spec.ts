import { test, expect } from '@playwright/test';

test.describe('Architecture Editor Drag and Drop', () => {
  test('allows dragging components from palette onto canvas and moving them', async ({ page }) => {
    // 1. Authenticate
    await page.goto('/login');
    await page.evaluate(() => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3YThlYjZlMS0wYjQ4LTQ0MDAtYmIwYi04ZDgwNWE0ZDcwNjQiLCJleHAiOjE3ODkzMDgwMzB9.49kK4tKPrAEHh02oyYNrK4fnVy1mZnVcvA9w28uAkV0';
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth-storage', JSON.stringify({
        state: {
          token,
          user: { id: '7a8eb6e1-0b48-4400-bb0b-8d805a4d7064', email: 'tester123@example.com', username: 'tester123' },
          isAuthenticated: true
        },
        version: 0
      }));
    });

    // 2. Create a clean project
    const project = await page.evaluate(async () => {
      const token = localStorage.getItem('auth_token');
      const res = await fetch('http://localhost:8000/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          name: 'E2E DnD Project ' + Date.now(),
          description: 'Testing DnD',
          architecture: { schemaVersion: '1.0', nodes: [], edges: [], settings: {} }
        })
      });
      return res.json();
    });

    // 3. Navigate to editor
    await page.goto(`/editor/${project.id}`);
    await page.waitForSelector('.react-flow');

    // 4. Verify canvas has positive height
    const canvas = page.locator('.react-flow');
    const bbox = await canvas.boundingBox();
    expect(bbox).not.toBeNull();
    expect(bbox!.height).toBeGreaterThan(400);

    // 5. Drag first component (Client) onto canvas
    const clientItem = page.locator('[draggable=true]').nth(0);
    await clientItem.dragTo(canvas, { targetPosition: { x: 200, y: 150 } });
    await expect(page.locator('.react-flow__node')).toHaveCount(1);

    // 6. Drag second component (API Gateway) onto canvas
    const gatewayItem = page.locator('[draggable=true]').nth(1);
    await gatewayItem.dragTo(canvas, { targetPosition: { x: 450, y: 200 } });
    await expect(page.locator('.react-flow__node')).toHaveCount(2);

    // 7. Click fallback: click 3rd component to add it
    const dbItem = page.locator('[draggable=true]').nth(2);
    await dbItem.click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);
  });
});
