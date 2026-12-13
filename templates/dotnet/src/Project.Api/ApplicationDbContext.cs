using Microsoft.EntityFrameworkCore;

namespace Project.Api;

/// <summary>Provides the Entity Framework Core database context.</summary>
/// <param name="options">The configured PostgreSQL context options.</param>
public sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options);
