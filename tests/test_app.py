import unittest

from fastapi.testclient import TestClient

from app import app


class IrisAppTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["modelLoaded"])

    def test_single_prediction(self):
        response = self.client.post("/predict", json={
            "sepal_length": 5.1,
            "sepal_width": 3.5,
            "petal_length": 1.4,
            "petal_width": 0.2,
        })
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertIn(body["flower"], ("setosa", "versicolor", "virginica"))
        self.assertEqual(set(body["probabilities"]), {"setosa", "versicolor", "virginica"})

    def test_batch_prediction(self):
        flowers = [{
            "sepal_length": 5.1,
            "sepal_width": 3.5,
            "petal_length": 1.4,
            "petal_width": 0.2,
        }]
        response = self.client.post("/api/predict/batch", json={"flowers": flowers})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 1)

    def test_validation_rejects_negative_values(self):
        response = self.client.post("/predict", json={
            "sepal_length": -1,
            "sepal_width": 3.5,
            "petal_length": 1.4,
            "petal_width": 0.2,
        })
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
