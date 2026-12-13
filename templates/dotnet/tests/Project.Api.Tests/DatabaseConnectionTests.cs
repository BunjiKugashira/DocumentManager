using Project.Api;

namespace Project.Api.Tests;

/// <summary>Tests the database configuration boundary.</summary>
public sealed class DatabaseConnectionTests
{
    /// <summary>Valid connection settings are accepted without changes.</summary>
    [Fact]
    public void RequireAcceptsValidConnectionString()
    {
        const string connection = "Host=localhost;Database=example;Username=example";
        Assert.Equal(connection, DatabaseConnection.Require(connection));
    }

    /// <summary>Invalid configuration is not included in error messages.</summary>
    [Fact]
    public void RequireDoesNotExposeInvalidSettings()
    {
        var exception = Assert.Throws<ArgumentException>(
            () => DatabaseConnection.Require("invalid-key=not-sensitive-test-data"));

        Assert.DoesNotContain("not-sensitive-test-data", exception.Message);
    }

    /// <summary>Missing or malformed settings are rejected.</summary>
    /// <param name="connection">The invalid connection settings.</param>
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    [InlineData("not a connection string")]
    [InlineData("Database=example")]
    [InlineData("Host=;Database=example")]
    [InlineData("Host=localhost;Port=invalid")]
    public void RequireRejectsMissingOrInvalidConnectionString(string? connection)
    {
        Assert.Throws<ArgumentException>(() => DatabaseConnection.Require(connection));
    }
}
