// __tests__/task-researcher.agent.test.js
const { questions } = require( '../task-researcher.agent' );
const { wizardInterfaces } = require( '../../lib/wizard' );

test( 'task researcher agent runs with mock wizard', async () => {
	const mockLogger = { info: vi.fn(), error: vi.fn(), warn: vi.fn() };
	const config = await wizardInterfaces.mock( questions, {
		logger: mockLogger,
	} );
	expect( config.researchTopic ).toBe( 'mock-value' );
	expect( config.depth ).toBe( 'summary' );
} );
import { vi } from 'vitest';

