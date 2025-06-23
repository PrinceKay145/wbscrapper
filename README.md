# WBScrapper

A web scraping application with a React frontend and Python backend.

## Project Structure

```
WBScrapper/
├── backend/           # Python backend code
├── frontend/          # React frontend code
└── README.md          # This file
```

## Getting Started

### Prerequisites

- Node.js (v14 or later)
- Python (3.8 or later)
- npm or yarn

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/your-username/WBScrapper.git
   cd WBScrapper
   ```

2. Set up the backend:

   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows use `venv\Scripts\activate`
   pip install -r requirements.txt
   ```

3. Set up the frontend:
   ```bash
   cd ../frontend
   npm install
   # or
   yarn install
   ```

### Running the Application

1. Start the backend server:

   ```bash
   cd backend
   source venv/bin/activate  # If not already activated
   python app.py  # or whatever your main backend file is called
   ```

2. In a new terminal, start the frontend:

   ```bash
   cd frontend
   npm start
   # or
   yarn start
   ```

3. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## Available Scripts

In the frontend directory, you can run:

- `npm start` or `yarn start` - Runs the app in development mode
- `npm test` or `yarn test` - Launches the test runner
- `npm run build` or `yarn build` - Builds the app for production

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
