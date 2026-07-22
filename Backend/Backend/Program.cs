using Microsoft.AspNetCore.StaticFiles;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using System.IO;
using System.Linq;

var builder = WebApplication.CreateBuilder(args);

// Налаштування CORS для підключення React
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll",
        policy => policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

var app = builder.Build();
app.UseCors("AllowAll");

// Папка, де будуть зберігатися 3D моделі
var uploadPath = Path.Combine(Directory.GetCurrentDirectory(), "Uploads");
if (!Directory.Exists(uploadPath))
{
    Directory.CreateDirectory(uploadPath);
}

// 1. Отримання списку файлів (Каталог)
app.MapGet("/api/files", () => Directory.GetFiles(uploadPath).Select(Path.GetFileName));

// 2. Додавання нового файлу
app.MapPost("/api/files/add", async (IFormFile file) =>
{
    if (file == null || file.Length == 0) return Results.BadRequest("Файл порожній");
    var path = Path.Combine(uploadPath, file.FileName);
    using var stream = new FileStream(path, FileMode.Create);
    await file.CopyToAsync(stream);
    return Results.Ok();
}).DisableAntiforgery();

// 3. Копіювання файлу
app.MapPost("/api/files/copy/{name}", (string name) =>
{
    var src = Path.Combine(uploadPath, name);
    var dest = Path.Combine(uploadPath, "copy_" + name);
    if (File.Exists(src))
    {
        File.Copy(src, dest, true);
        return Results.Ok();
    }
    return Results.NotFound();
});

// 4. Видалення файлу
app.MapDelete("/api/files/{name}", (string name) =>
{
    var path = Path.Combine(uploadPath, name);
    if (File.Exists(path))
    {
        File.Delete(path);
        return Results.Ok();
    }
    return Results.NotFound();
});

// 5. Відправка на друк (Імітація)
app.MapPost("/api/files/print/{name}", (string name) =>
{
    return Results.Ok(new { message = $"Файл '{name}' успішно відправлено на 3D-принтер!" });
});

// Навчаємо сервер розпізнавати формати 3D-моделей
var provider = new FileExtensionContentTypeProvider();
provider.Mappings[".glb"] = "model/gltf-binary";
provider.Mappings[".gltf"] = "model/gltf+json";

// Налаштування для роздачі файлів моделей у браузер
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadPath),
    RequestPath = "/models",
    ContentTypeProvider = provider, // Вказуємо серверу використовувати наші нові типи файлів
    OnPrepareResponse = ctx =>
    {
        // Дозволяємо React-додатку завантажувати ці файли (CORS)
        ctx.Context.Response.Headers.Append("Access-Control-Allow-Origin", "*");
        ctx.Context.Response.Headers.Append("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    }
});