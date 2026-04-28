# Infraestructura de Despliegue - Flappy Kiro

## Recursos AWS

| Recurso | Valor |
|---|---|
| Cuenta AWS | `908027415019` |
| Región | `us-east-1` |
| S3 Bucket | `flappy-kiro-908027415019` |
| CloudFront ID | `EGYSSXBPAZT61` |
| CloudFront ARN | `arn:aws:cloudfront::908027415019:distribution/EGYSSXBPAZT61` |
| URL pública | `https://d3en6yc32f3go9.cloudfront.net` |

## Arquitectura

```
Usuario
  │
  ▼
CloudFront (HTTPS, CDN global)
  │  d3en6yc32f3go9.cloudfront.net
  │  PriceClass_100 (América + Europa)
  │
  ▼
S3 Static Website
  │  flappy-kiro-908027415019.s3-website-us-east-1.amazonaws.com
  │  Hosting estático habilitado
  │  Acceso público de lectura
  │
  ▼
Archivos del juego
  ├── index.html
  ├── assets/
  ├── scripts/
  └── styles/
```

## Cómo redesplegar

Cuando hagas cambios en el código, sube los archivos actualizados a S3:

```bash
# Configurar credenciales AWS primero
export AWS_DEFAULT_REGION="us-east-1"
export AWS_ACCESS_KEY_ID="..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."   # solo si usas credenciales temporales

# Subir archivos
aws s3 sync . s3://flappy-kiro-908027415019 \
  --exclude ".git/*" \
  --exclude ".kiro/settings/*" \
  --exclude "node_modules/*" \
  --exclude "tests/*" \
  --exclude ".DS_Store" \
  --exclude "infra/*"

# Invalidar caché de CloudFront para que los cambios sean inmediatos
aws cloudfront create-invalidation \
  --distribution-id EGYSSXBPAZT61 \
  --paths "/*"
```

## Limpiar recursos (evitar cargos)

Si estás fuera del evento AWS, elimina los recursos cuando no los necesites:

```bash
# 1. Vaciar el bucket S3
aws s3 rm s3://flappy-kiro-908027415019 --recursive

# 2. Eliminar el bucket
aws s3api delete-bucket --bucket flappy-kiro-908027415019

# 3. Deshabilitar la distribución CloudFront (obligatorio antes de eliminar)
aws cloudfront get-distribution-config --id EGYSSXBPAZT61
# Copiar el ETag del resultado anterior y usarlo abajo:
aws cloudfront update-distribution --id EGYSSXBPAZT61 \
  --if-match <ETag> \
  --distribution-config '{"Enabled": false, ...}'

# 4. Eliminar la distribución (solo cuando Status = Disabled)
aws cloudfront delete-distribution --id EGYSSXBPAZT61 --if-match <ETag>
```

## Notas

- Las credenciales del evento AWS son temporales y expiran al finalizar el workshop
- CloudFront tarda 5-15 minutos en propagar cambios globalmente
- La invalidación de caché (`/*`) aplica los cambios inmediatamente
