import { describe, it, expect, beforeEach, vi } from 'vitest';
import { validateConfiguration, diffValues, describeConfiguration } from '../config.mts';

describe( 'config', () => {
	describe( 'validateConfiguration', () => {
		it( 'should validate a valid configuration', () => {
			const config = {
				theme_slug: 'my-theme',
				theme_name: 'My Theme',
				author: 'Test Author',
				theme_uri: 'https://example.com/theme',
			};

			const result = validateConfiguration( config );
			expect( result.valid ).toBe( true );
			expect( result.errors ).toHaveLength( 0 );
		} );

		it( 'should reject non-object input', () => {
			const result = validateConfiguration( 'not an object' );
			expect( result.valid ).toBe( false );
			expect( result.errors.length ).toBeGreaterThan( 0 );
		} );

		it( 'should reject array input', () => {
			const result = validateConfiguration( [ 'array' ] );
			expect( result.valid ).toBe( false );
		} );

		it( 'should reject null input', () => {
			const result = validateConfiguration( null );
			expect( result.valid ).toBe( false );
		} );

		it( 'should return normalised values with sources', () => {
			const config = {
				theme_slug: 'test-theme',
				theme_name: 'Test',
				author: 'Author',
				theme_uri: 'https://example.com',
			};

			const result = validateConfiguration( config );
			expect( result.normalised.theme_slug.source ).toBe( 'supplied' );
			expect( result.values.theme_slug ).toBe( 'test-theme' );
		} );

		it( 'should detect unknown fields', () => {
			const config = {
				theme_slug: 'test',
				theme_name: 'Test',
				author: 'Author',
				theme_uri: 'https://example.com',
				unknown_field: 'value',
			};

			const result = validateConfiguration( config );
			expect( result.warnings.length ).toBeGreaterThan( 0 );
		} );

		it( 'should include warnings in result', () => {
			const result = validateConfiguration( {
				theme_slug: 'test',
				theme_name: 'Test',
				author: 'Author',
				theme_uri: 'https://example.com',
			} );

			expect( Array.isArray( result.warnings ) ).toBe( true );
		} );
	} );

	describe( 'diffValues', () => {
		it( 'should detect changes between configurations', () => {
			const before = { theme_slug: 'old-theme', version: '1.0.0' };
			const after = { theme_slug: 'new-theme', version: '1.0.0' };

			const changes = diffValues( before, after );
			expect( changes ).toHaveLength( 1 );
			expect( changes[ 0 ].field ).toBe( 'theme_slug' );
			expect( changes[ 0 ].before ).toBe( 'old-theme' );
			expect( changes[ 0 ].after ).toBe( 'new-theme' );
		} );

		it( 'should return empty array when configs match', () => {
			const before = { theme_slug: 'theme', version: '1.0.0' };
			const after = { theme_slug: 'theme', version: '1.0.0' };

			const changes = diffValues( before, after );
			expect( changes ).toHaveLength( 0 );
		} );

		it( 'should detect added fields', () => {
			const before = { theme_slug: 'theme' };
			const after = { theme_slug: 'theme', version: '1.0.0' };

			const changes = diffValues( before, after );
			expect( changes ).toContainEqual( {
				field: 'version',
				before: undefined,
				after: '1.0.0',
			} );
		} );

		it( 'should detect removed fields', () => {
			const before = { theme_slug: 'theme', version: '1.0.0' };
			const after = { theme_slug: 'theme' };

			const changes = diffValues( before, after );
			expect( changes ).toContainEqual( {
				field: 'version',
				before: '1.0.0',
				after: undefined,
			} );
		} );
	} );

	describe( 'describeConfiguration', () => {
		it( 'should return configuration description', () => {
			const description = describeConfiguration();

			expect( description.fields ).toBeDefined();
			expect( description.limits ).toBeDefined();
			expect( description.destination ).toBeDefined();
			expect( description.contract ).toBeDefined();
		} );

		it( 'should include all required fields', () => {
			const description = describeConfiguration();
			const fields = description.fields;

			expect( fields.theme_slug ).toBeDefined();
			expect( fields.theme_name ).toBeDefined();
			expect( fields.author ).toBeDefined();
			expect( fields.theme_uri ).toBeDefined();
		} );

		it( 'should mark required fields correctly', () => {
			const description = describeConfiguration();

			expect( description.fields.theme_slug.required ).toBe( true );
			expect( description.fields.theme_name.required ).toBe( true );
			expect( description.fields.author.required ).toBe( true );
			expect( description.fields.theme_uri.required ).toBe( true );
		} );

		it( 'should include field descriptions', () => {
			const description = describeConfiguration();

			expect( description.fields.theme_slug.description ).toBeDefined();
			expect( typeof description.fields.theme_slug.description ).toBe(
				'string'
			);
		} );

		it( 'should include field patterns and constraints', () => {
			const description = describeConfiguration();

			expect( description.fields.theme_slug.pattern ).toBeDefined();
			expect( description.limits ).toContainEqual(
				expect.stringContaining( 'theme_slug' )
			);
		} );

		it( 'should include examples for fields', () => {
			const description = describeConfiguration();

			expect( description.fields.theme_slug.examples ).toBeDefined();
			expect( Array.isArray( description.fields.theme_slug.examples ) ).toBe(
				true
			);
		} );
	} );
} );
