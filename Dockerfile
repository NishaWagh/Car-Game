FROM nginx:alpine
COPY index.html game.js /usr/share/nginx/html/
RUN chmod 644 /usr/share/nginx/html/index.html /usr/share/nginx/html/game.js
EXPOSE 80
