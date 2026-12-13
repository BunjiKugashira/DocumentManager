namespace Project.Api;

/// <summary>Provides the database health HTTP endpoint.</summary>
public static class DatabaseHealthEndpoint
{
    /// <summary>Checks database availability.</summary>
    /// <param name="services">The request services providing the database probe.</param>
    /// <param name="logger">The logger for database failures.</param>
    /// <param name="cancellationToken">The request cancellation token.</param>
    /// <returns>A JSON HTTP response indicating database availability.</returns>
    /// <exception cref="OperationCanceledException">The request was cancelled.</exception>
    public static async Task<IResult> CheckAsync(
        IServiceProvider services,
        ILoggerFactory logger,
        CancellationToken cancellationToken)
    {
        try
        {
            var probe = services.GetRequiredService<IDatabaseHealthProbe>();
            if (await probe.IsAvailableAsync(cancellationToken))
            {
                return Results.Ok(new { status = "ok" });
            }
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception)
        {
            logger.CreateLogger("DatabaseHealth").LogError("Database health check failed.");
            return Results.Json(new { status = "unavailable" }, statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        logger.CreateLogger("DatabaseHealth").LogWarning("Database health check reported an unavailable database.");
        return Results.Json(new { status = "unavailable" }, statusCode: StatusCodes.Status503ServiceUnavailable);
    }
}
