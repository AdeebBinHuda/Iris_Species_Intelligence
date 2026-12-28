# Iris Species Intelligence

Iris Species Intelligence is a full-stack machine-learning application that predicts one of three iris species from four flower measurements. It includes a FastAPI backend, a responsive browser interface, model-training utilities, automated tests, and Docker support.

**Application:** <http://127.0.0.1:8000>  
**Swagger documentation:** <http://127.0.0.1:8000/docs>  
**ReDoc documentation:** <http://127.0.0.1:8000/redoc>

## Table of contents

- [Features](#features)
- [Technologies](#technologies)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Local setup](#local-setup)
- [Running the application](#running-the-application)
- [Using the frontend](#using-the-frontend)
- [API reference](#api-reference)
- [Retraining the model](#retraining-the-model)
- [Running tests](#running-tests)
- [Docker](#docker)
- [Development notes](#development-notes)
- [License](#license)

## Features

- Predict iris species from sepal length, sepal width, petal length, and petal width
- Return predicted species, confidence, and class probabilities
- Submit up to 100 measurements in one batch request
- Review the latest 50 in-session predictions
- Clear prediction history
- Load built-in measurement examples
- Monitor backend and model status
- Use interactive Swagger and ReDoc documentation
- Run the application on desktop or mobile
- Build and deploy with Docker

## Technologies

- **Backend:** FastAPI and Uvicorn
- **Machine learning:** scikit-learn, Random Forest, NumPy
- **Serialization:** Joblib
- **Frontend:** HTML, CSS, and vanilla JavaScript
- **Validation:** Pydantic
- **Testing:** Python unittest and FastAPI TestClient
- **Deployment:** Docker

## Project structure

```text
.
|-- app.py                FastAPI application and API endpoints
|-- train.py              Model training and evaluation script
|-- requirements.txt      Python dependencies
|-- Dockerfile            Container build configuration
|-- README.md             Project documentation
|-- LICENSE               MIT license
|-- model/
|   `-- model.joblib      Trained Random Forest classifier
|-- static/
|   |-- index.html        Main browser interface
|   |-- styles.css        Responsive application styles
|   `-- app.js            Frontend API integration
`-- tests/
    `-- test_app.py       Backend API tests
```

## Prerequisites

- Python 3.11 or newer
- pip
- Docker Desktop or Docker Engine (optional)

Windows PowerShell commands are used below.

## Local setup

From the project directory:

```powershell
python -m venv env
.\env\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell prevents virtual-environment activation, enable scripts for the current process:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\env\Scripts\Activate.ps1
```

## Running the application

Start the development server:

```powershell
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

Then open:

- Web interface: <http://127.0.0.1:8000>
- Swagger UI: <http://127.0.0.1:8000/docs>
- ReDoc: <http://127.0.0.1:8000/redoc>
- Health endpoint: <http://127.0.0.1:8000/health>

Stop the server with `Ctrl+C`.

## Using the frontend

1. Open the application.
2. Enter four flower measurements in centimeters.
3. Select **Run prediction**.
4. Review the predicted species, confidence, and probabilities.
5. Open **History** to review recent predictions.
6. Open **Batch** to classify multiple comma-separated rows at once.

Example batch input:

```text
5.1,3.5,1.4,0.2
5.9,2.8,4.3,1.3
6.5,3.0,5.8,2.2
```

## API reference

All measurements are in centimeters. Individual and batch values must be between `0` and `10`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Web interface |
| `GET` | `/health` | API and model health |
| `GET` | `/api/species` | Species descriptions |
| `GET` | `/api/examples` | Example flower measurements |
| `GET` | `/api/history` | Latest session predictions |
| `DELETE` | `/api/history` | Clear session prediction history |
| `POST` | `/predict` | Predict one flower |
| `POST` | `/api/predict/batch` | Predict between 1 and 100 flowers |

### Predict one flower

**Request**

```http
POST /predict
Content-Type: application/json
```

```json
{
  "sepal_length": 5.1,
  "sepal_width": 3.5,
  "petal_length": 1.4,
  "petal_width": 0.2
}
```

**Example response**

```json
{
  "prediction": 0,
  "flower": "setosa",
  "confidence": 1.0,
  "probabilities": {
    "setosa": 1.0,
    "versicolor": 0.0,
    "virginica": 0.0
  },
  "features": {
    "sepal_length": 5.1,
    "sepal_width": 3.5,
    "petal_length": 1.4,
    "petal_width": 0.2
  }
}
```

### Predict multiple flowers

```http
POST /api/predict/batch
Content-Type: application/json
```

```json
{
  "flowers": [
    {
      "sepal_length": 5.1,
      "sepal_width": 3.5,
      "petal_length": 1.4,
      "petal_width": 0.2
    },
    {
      "sepal_length": 6.5,
      "sepal_width": 3.0,
      "petal_length": 5.8,
      "petal_width": 2.2
    }
  ]
}
```

Example command in PowerShell:

```powershell
curl.exe -X POST "http://127.0.0.1:8000/predict" `
  -H "Content-Type: application/json" `
  -d '{\"sepal_length\":5.1,\"sepal_width\":3.5,\"petal_length\":1.4,\"petal_width\":0.2}'
```

Invalid values return HTTP `422` with Pydantic validation details.

## Retraining the model

Train a new classifier and replace `model/model.joblib`:

```powershell
python train.py
```

The training script:

- Loads the scikit-learn Iris dataset
- Uses a stratified 80/20 train-test split
- Trains a 200-tree Random Forest classifier
- Reports test accuracy and a classification report
- Saves the result to `model/model.joblib`

The current retrained model achieved 90% accuracy on the test split.

## Running tests

Run all unit tests:

```powershell
python -m unittest discover -s tests -v
```

Tests cover health, single prediction, batch prediction, and request validation.

## Docker

Build the image:

```powershell
docker build -t iris-intelligence .
```

Run the container:

```powershell
docker run --rm -p 8000:8000 --name iris-intelligence iris-intelligence
```

Open <http://127.0.0.1:8000>. Stop and remove the container with:

```powershell
docker stop iris-intelligence
```

## Development notes

- Prediction history is kept in memory and resets when the server restarts.
- The application does not currently require authentication.
- CORS currently allows browser requests from any origin.
- Production deployments should configure authentication, an allowed-origin list, persistent storage, HTTPS, and process monitoring.
- Restart the server after replacing `model/model.joblib` because the model is loaded during application startup.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
