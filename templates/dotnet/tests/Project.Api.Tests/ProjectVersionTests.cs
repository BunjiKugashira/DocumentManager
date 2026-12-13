using Project.Api;

using System.Diagnostics;
using System.Reflection;
using System.Text.Json;

namespace Project.Api.Tests;

/// <summary>Tests .NET version metadata against the project version.</summary>
public sealed class ProjectVersionTests
{
    /// <summary>The built assemblies use the root package version.</summary>
    [Fact]
    public void AssembliesUseRootPackageVersion()
    {
        using var package = JsonDocument.Parse(File.ReadAllText(Path.Combine(FindProjectRoot(), "package.json")));
        var expected = package.RootElement.GetProperty("version").GetString();
        Assert.NotNull(expected);
        Assert.NotEmpty(expected);
        var expectedAssemblyVersion = Version.Parse(expected.Split('-', '+')[0] + ".0");
        foreach (var assembly in new[] { typeof(DatabaseHealthEndpoint).Assembly, typeof(ProjectVersionTests).Assembly })
        {
            var actual = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
            Assert.True(actual == expected || actual?.StartsWith(
                expected + (expected.Contains('+') ? "." : "+"), StringComparison.Ordinal) == true);
            Assert.Equal(expectedAssemblyVersion, assembly.GetName().Version);
            Assert.Equal(expectedAssemblyVersion.ToString(), FileVersionInfo.GetVersionInfo(assembly.Location).FileVersion);
        }
    }

    /// <summary>Inconsistent assembly version overrides fail explicitly.</summary>
    /// <param name="property">The version property being overridden.</param>
    [Theory]
    [InlineData("AssemblyVersion")]
    [InlineData("FileVersion")]
    [InlineData("InformationalVersion")]
    public async Task RejectsConflictingAssemblyVersion(string property)
    {
        var startInfo = new ProcessStartInfo("dotnet")
        {
            ArgumentList =
            {
                "msbuild",
                Path.Combine(FindProjectRoot(), "src", "Project.Api", "Project.Api.csproj"),
                "-target:SetRootPackageVersion",
                "-nologo",
                $"-property:{property}=conflicting-version"
            },
            RedirectStandardOutput = true,
            RedirectStandardError = true
        };
        using var process = Process.Start(startInfo);
        Assert.NotNull(process);
        var cancellationToken = TestContext.Current.CancellationToken;
        var output = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var errors = process.StandardError.ReadToEndAsync(cancellationToken);
        await process.WaitForExitAsync(cancellationToken);
        Assert.NotEqual(0, process.ExitCode);
        Assert.Contains($"{property} must match the root package.json.", await output + await errors);
    }

    private static string FindProjectRoot()
    {
        DirectoryInfo? directory = new(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "package.json")))
        {
            directory = directory.Parent;
        }

        Assert.NotNull(directory);
        return directory.FullName;
    }
}
