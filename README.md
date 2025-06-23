# 🛒 WBScrapper - Wildberries Product Analytics

_[Русская версия ниже](#russian-version)_

## Overview

A full-stack web application for analyzing Wildberries products with scraping capabilities and interactive data visualization.

**Tech Stack:** React + TypeScript, FastAPI, PostgreSQL, Docker, Tailwind CSS

## Features

- 🔍 **Product Scraping** - Parse Wildberries products by category
- 📊 **Interactive Charts** - Price distribution and discount vs rating analysis
- 🎛️ **Advanced Filters** - Filter by price, rating, reviews with sorting
- 📱 **Responsive UI** - Modern interface with Russian localization
- 🚀 **REST API** - Auto-generated documentation with Swagger

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 16+

### 1. Clone & Setup

```bash
git clone <repo-url>
cd WBScrapper
```

### 2. Start Backend + Database

```bash
docker-compose up
```

### 3. Start Frontend

```bash
cd frontend
npm install
npm start
```

### 4. Open Application

- **Frontend**: http://localhost:3000
- **API Docs**: http://localhost:8000/docs

## API Usage

```bash
# Scrape products
POST /api/scrape/ {"category": "smartphones"}

# Get filtered products
GET /api/products/?min_price=5000&min_rating=4.0&sort_by=price

# Get statistics
GET /api/products/stats/
```

## Project Structure

```
WBScrapper/
├── docker-compose.yml     # Backend + DB orchestration
├── backend/               # FastAPI + PostgreSQL
│   ├── main.py           # API application
│   ├── scraper.py        # Wildberries scraper
│   └── models.py         # Database models
└── frontend/             # React + TypeScript
    ├── src/App.tsx       # Main component
    └── package.json      # Dependencies
```

---

## Russian Version

## Обзор

Полнофункциональное веб-приложение для анализа товаров Wildberries с возможностью парсинга и интерактивной визуализацией данных.

**Технологии:** React + TypeScript, FastAPI, PostgreSQL, Docker, Tailwind CSS

## Возможности

- 🔍 **Парсинг товаров** - Сбор данных о товарах Wildberries по категориям
- 📊 **Интерактивные диаграммы** - Анализ распределения цен и зависимости скидок от рейтинга
- 🎛️ **Продвинутые фильтры** - Фильтрация по цене, рейтингу, отзывам с сортировкой
- 📱 **Отзывчивый интерфейс** - Современный дизайн с русской локализацией
- 🚀 **REST API** - Автогенерируемая документация через Swagger

## Быстрый запуск

### Требования

- Docker и Docker Compose
- Node.js 16+

### 1. Клонирование и настройка

```bash
git clone <repo-url>
cd WBScrapper
```

### 2. Запуск Backend + База данных

```bash
docker-compose up
```

### 3. Запуск Frontend

```bash
cd frontend
npm install
npm start
```

### 4. Открыть приложение

- **Интерфейс**: http://localhost:3000
- **API документация**: http://localhost:8000/docs

## Использование API

```bash
# Парсинг товаров
POST /api/scrape/ {"category": "смартфоны"}

# Получение отфильтрованных товаров
GET /api/products/?min_price=5000&min_rating=4.0&sort_by=price

# Получение статистики
GET /api/products/stats/
```

## Структура проекта

```
WBScrapper/
├── docker-compose.yml     # Оркестрация Backend + БД
├── backend/               # FastAPI + PostgreSQL
│   ├── main.py           # API приложение
│   ├── scraper.py        # Парсер Wildberries
│   └── models.py         # Модели базы данных
└── frontend/             # React + TypeScript
    ├── src/App.tsx       # Главный компонент
    └── package.json      # Зависимости
```

---

## Author / Автор

**Ridwan A. Adebayo**

- GitHub: [@PrinceKay145](https://github.com/PrinceKay145)
- LinkedIn: [princekay145](https://www.linkedin.com/in/princekay145/)
- Email: princekay145@gmail.com
