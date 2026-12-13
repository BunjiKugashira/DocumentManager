using Microsoft.EntityFrameworkCore;

namespace Project.Api;

/// <summary>Checks PostgreSQL availability through Entity Framework Core.</summary>
/// <param name="context">The database context used by the probe.</param>
public sealed class DatabaseHealthProbe(ApplicationDbContext context) : IDatabaseHealthProbe
{
    /// <summary>Checks whether the configured database is reachable.</summary>
    /// <param name="cancellationToken">The cancellation token for the check.</param>
    /// <returns>Whether the database is available.</returns>
    /// <exception cref="OperationCanceledException">The check was cancelled.</exception>
    public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
        => context.Database.CanConnectAsync(cancellationToken);
}
