<?php

namespace Tests\Feature;

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class FoodSearchTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
    }

    public function test_guests_can_search_open_food_facts(): void
    {
        Http::fake(['search.openfoodfacts.org/*' => Http::response(['hits' => [['code' => '1', 'product_name' => 'Apfel']]])]);

        $this->getJson('/api/food-search?q=%20apfel%20&langs=de')->assertOk()
            ->assertJsonPath('hits.0.product_name', 'Apfel');

        Http::assertSent(fn (Request $request) => $request['q'] === 'apfel' && $request['langs'] === 'de');
    }

    public function test_an_empty_query_does_not_call_the_api(): void
    {
        Http::fake();

        $this->getJson('/api/food-search?q=%20')->assertOk()->assertExactJson(['hits' => []]);

        Http::assertNothingSent();
    }

    public function test_an_api_error_returns_no_hits(): void
    {
        Http::fake(['*' => Http::response('kaputt', 503)]);

        $this->getJson('/api/food-search?q=apfel')->assertOk()->assertExactJson(['hits' => []]);
    }

    public function test_a_timeout_returns_no_hits(): void
    {
        Http::fake(['*' => Http::failedConnection()]);

        $this->getJson('/api/food-search?q=apfel')->assertOk()->assertExactJson(['hits' => []]);
    }
}
