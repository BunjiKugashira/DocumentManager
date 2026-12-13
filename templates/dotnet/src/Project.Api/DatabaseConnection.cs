using Npgsql;

namespace Project.Api;

/// <summary>Validates PostgreSQL connection configuration.</summary>
public static class DatabaseConnection
{
    /// <summary>Validates a PostgreSQL connection string.</summary>
    /// <param name="value">The connection string supplied by the deployment environment.</param>
    /// <returns>The validated connection string.</returns>
    /// <exception cref="ArgumentException">The string is missing or invalid.</exception>
    public static string Require(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new ArgumentException("Database connection settings are missing or invalid.");
        }

        NpgsqlConnectionStringBuilder settings;
        try
        {
            settings = new NpgsqlConnectionStringBuilder(value);
        }
        catch (ArgumentException)
        {
            throw new ArgumentException("Database connection settings are missing or invalid.");
        }

        if (string.IsNullOrWhiteSpace(settings.Host))
        {
            throw new ArgumentException("Database connection settings are missing or invalid.");
        }

        return value;
    }
}
