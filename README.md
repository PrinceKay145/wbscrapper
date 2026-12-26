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

## Local demo (synthetic data only)

With dependencies installed, run `cd frontend && REACT_APP_DEMO=true npm start`. No backend is needed. Demo additions stay in memory until reload. Without this flag the app reads the API, and submitting a category initiates an actual import. Search, filters and sorting use the last loaded snapshot. Refresh explicitly for newer data.

Offline checks from the project root, with frontend and backend dependencies installed

```sh
(cd frontend && CI=true npm test -- --watchAll=false --runInBand)
(cd frontend && REACT_APP_DEMO=true GENERATE_SOURCEMAP=false npm run build)
(cd backend && python -m unittest -v)
```

The demo build skips source maps to reduce build work and output size. Omit `GENERATE_SOURCEMAP=false` for source-level debugging. The regular production build is unchanged.

### Keep local Python environments outside the reload directory

Compose mounts `backend/` at `/app`. Uvicorn watches Python files there, including any virtual environment under `backend/`. For local tests, create the environment at the project root instead. From the repository root on macOS or Linux, run

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r backend/requirements.txt
(cd backend && python -m unittest -v)
```

If you already have an environment inside `backend/`, activating a new one alone leaves the old files in the watched tree. Verify the replacement before retiring the old environment. Compose alone needs no host Python environment.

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
docker compose -f backend/docker-compose.yml up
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
POST /api/scrape/?category=smartphones

# Get filtered products
GET /api/products/?min_price=5000&min_rating=4.0&sort_by=price

# Get statistics
GET /api/products/stats/
```

## Project Structure

```
WBScrapper/
├── backend/               # FastAPI + PostgreSQL
│   ├── main.py           # API application
│   ├── docker-compose.yml
│   ├── scrapper.py        # Wildberries scraper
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

## Локальная демонстрация

После установки зависимостей выполните `cd frontend && REACT_APP_DEMO=true npm start`. Данные вымышлены, подключение к API не требуется. Добавленные примеры исчезают при перезагрузке. Без этого флага приложение читает данные из API, а загрузка категории запускает настоящий импорт. Фильтры работают с последней загруженной выборкой.

Для локальных тестов создавайте виртуальное окружение Python в корне проекта, вне `backend/`. Иначе Uvicorn при автоперезагрузке проверяет и файлы окружения. Для пробной сборки можно отключить карты исходного кода командой `cd frontend && REACT_APP_DEMO=true GENERATE_SOURCEMAP=false npm run build`. Для отладки оставьте карты включёнными.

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
docker compose -f backend/docker-compose.yml up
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
POST /api/scrape/?category=смартфоны

# Получение отфильтрованных товаров
GET /api/products/?min_price=5000&min_rating=4.0&sort_by=price

# Получение статистики
GET /api/products/stats/
```

## Структура проекта

```
WBScrapper/
├── backend/               # FastAPI + PostgreSQL
│   ├── main.py           # API приложение
│   ├── docker-compose.yml
│   ├── scrapper.py        # Парсер Wildberries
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
