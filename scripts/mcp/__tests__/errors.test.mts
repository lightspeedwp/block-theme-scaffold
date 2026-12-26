import { describe, it, expect } from 'vitest';
import { CODES, GenerationError } from '../errors.mts';

describe( 'GenerationError', () => {
	it( 'should create an error with code and message', () => {
		const error = new GenerationError(
			CODES.INVALID_CONFIG,
			'Invalid configuration'
		);

		expect( error.code ).toBe( CODES.INVALID_CONFIG );
		expect( error.message ).toBe( 'Invalid configuration' );
		expect( error.name ).toBe( 'GenerationError' );
	} );

	it( 'should include details', () => {
		const details = { field: 'theme_slug', reason: 'Too long' };
		const error = new GenerationError(
			CODES.INVALID_CONFIG,
			'Invalid field',
			details
		);

		expect( error.details ).toEqual( details );
	} );

	it( 'should convert to JSON', () => {
		const error = new GenerationError(
			CODES.UNSAFE_DESTINATION,
			'Unsafe path',
			{ path: '/etc/passwd' }
		);

		const json = error.toJSON();
		expect( json.code ).toBe( CODES.UNSAFE_DESTINATION );
		expect( json.message ).toBe( 'Unsafe path' );
		expect( json.details ).toEqual( { path: '/etc/passwd' } );
	} );

	it( 'should work with all error codes', () => {
		Object.values( CODES ).forEach( ( code ) => {
			const error = new GenerationError( code, `Error: ${ code }` );
			expect( error.code ).toBe( code );
		} );
	} );

	it( 'should have default empty details', () => {
		const error = new GenerationError( CODES.INTERNAL, 'Error' );
		expect( error.details ).toEqual( {} );
	} );
} );
