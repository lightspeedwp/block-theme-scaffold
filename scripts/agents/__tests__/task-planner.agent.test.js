// __tests__/task-planner.agent.test.js
const { questions } = require( '../task-planner.agent' );
const { wizardInterfaces } = require( '../../lib/wizard' );

test( 'task planner agent runs with mock wizard', async () => {
	const mockLogger = { info: vi.fn(), error: vi.fn(), warn: vi.fn() };
	const config = await wizardInterfaces.mock( questions, {
		logger: mockLogger,
	} );
	expect( config.planType ).toBe( 'feature' );
	expect( config.priority ).toBe( 'medium' );
} );
import { vi } from 'vitest';

