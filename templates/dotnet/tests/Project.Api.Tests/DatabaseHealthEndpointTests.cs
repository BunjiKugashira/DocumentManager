using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

using Project.Api;

using System.Net;
using System.Net.Http.Json;

namespace Project.Api.Tests;

/// <summary>Tests the database health endpoint through HTTP.</summary>
public sealed class DatabaseHealthEndpointTests
{
    /// <summary>A healthy database produces a successful response.</summary>
    [Fact]
    public async Task GetReportsAvailableDatabase()
    {
        await using var app = CreateApplication(new FakeProbe(true));
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health/database", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("ok", (await response.Content.ReadFromJsonAsync<HealthResponse>(
            cancellationToken: TestContext.Current.CancellationToken))?.Status);
    }

    /// <summary>Missing database configuration produces a service-unavailable response.</summary>
    [Fact]
    public async Task GetReportsMissingConfiguration()
    {
        await using var app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.ConfigureAppConfiguration((_, configuration) =>
                configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["ConnectionStrings:Database"] = null,
                })));
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health/database", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
    }

    /// <summary>A database error is reported without exposing internal details.</summary>
    [Fact]
    public async Task GetReportsProbeErrorWithoutDetails()
    {
        await using var app = CreateApplication(new ThrowingProbe());
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health/database", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.DoesNotContain("internal details", await response.Content.ReadAsStringAsync(
            TestContext.Current.CancellationToken));
    }

    /// <summary>An unavailable database produces a service-unavailable response.</summary>
    [Fact]
    public async Task GetReportsUnavailableDatabase()
    {
        await using var app = CreateApplication(new FakeProbe(false));
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health/database", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("unavailable", (await response.Content.ReadFromJsonAsync<HealthResponse>(
            cancellationToken: TestContext.Current.CancellationToken))?.Status);
    }

    private static WebApplicationFactory<Program> CreateApplication(IDatabaseHealthProbe probe)
        => new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IDatabaseHealthProbe>();
                services.AddSingleton(probe);
            }));

    private sealed record HealthResponse(string Status);

    private sealed class FakeProbe(bool available) : IDatabaseHealthProbe
    {
        public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
            => Task.FromResult(available);
    }

    private sealed class ThrowingProbe : IDatabaseHealthProbe
    {
        public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
            => throw new InvalidOperationException("internal details");
    }
}
