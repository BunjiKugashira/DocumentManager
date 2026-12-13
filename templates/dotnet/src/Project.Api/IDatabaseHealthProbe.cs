namespace Project.Api;

/// <summary>Checks whether the database is available.</summary>
public interface IDatabaseHealthProbe
{
    /// <summary>Checks whether the database is reachable.</summary>
    /// <param name="cancellationToken">The cancellation token for the check.</param>
    /// <returns>Whether the database is available.</returns>
    /// <exception cref="OperationCanceledException">The check was cancelled.</exception>
    Task<bool> IsAvailableAsync(CancellationToken cancellationToken);
}
