// __tests__/code-quality.agent.test.js
const { questions } = require( '../code-quality.agent' );
const { wizardInterfaces } = require( '../../lib/wizard' );

test( 'code-quality agent runs with mock wizard', async () => {
	const mockLogger = { info: vi.fn(), error: vi.fn(), warn: vi.fn() };
	const config = await wizardInterfaces.mock( questions, {
		logger: mockLogger,
	} );
	expect( config.checkType ).toBe( 'lint' );
	expect( config.target ).toBe( 'mock-value' );
} );
import { vi } from 'vitest';

