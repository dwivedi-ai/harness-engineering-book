# The web book in site/, served as a static site on port 8080
# (health check: /health). Launchpad builds this image on each push.
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/

EXPOSE 8080
