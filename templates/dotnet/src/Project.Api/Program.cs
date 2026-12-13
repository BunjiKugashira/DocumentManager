using Microsoft.EntityFrameworkCore;

using Project.Api;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ApplicationDbContext>((services, options) =>
    options.UseNpgsql(DatabaseConnection.Require(
        services.GetRequiredService<IConfiguration>().GetConnectionString("Database"))));
builder.Services.AddScoped<IDatabaseHealthProbe, DatabaseHealthProbe>();

var app = builder.Build();
app.MapGet("/health/database", DatabaseHealthEndpoint.CheckAsync);
app.Run();

/// <summary>Exposes the application entry point to integration tests.</summary>
public partial class Program;
