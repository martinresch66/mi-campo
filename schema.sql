create extension if not exists postgis;
create table campos(id serial primary key, nombre text not null);
create table usuarios(id serial primary key, campo_id int not null references campos, email text unique not null, clave text not null,
  rol text not null check (rol in ('admin','dueno','encargado','empleado','veterinario','contador')));
create table figuras(id serial primary key, campo_id int not null references campos, tipo text not null check (tipo in ('campo','lote','punto')),
  geom geography not null, datos jsonb not null default '{}');
