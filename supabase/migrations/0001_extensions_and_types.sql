begin;

create extension if not exists pgcrypto;

create schema if not exists app;

create type app.user_role as enum ('admin', 'collector', 'generator', 'cliente');
create type app.seller_type as enum ('collector', 'point', 'mixed');
create type app.market_type as enum ('resale', 'recycling');
create type app.order_status as enum (
  'available',
  'pending',
  'in-progress',
  'picked-up',
  'confirmed',
  'delivered',
  'cancelled'
);
create type app.fulfillment_type as enum ('collector', 'point');
create type app.tire_condition as enum ('excelente', 'buena', 'regular', 'desgastada');
create type app.payment_preference as enum ('points', 'cash', 'cash_points');

commit;
