import unittest
from router import select_backend

class RoutingTests(unittest.TestCase):
    def test_default(self):
        self.assertEqual(select_backend(), 'local')
    def test_private_never_cloud(self):
        with self.assertRaises(RuntimeError):
            select_backend(private=True, cloud_allowed=True, experimental=True, local_ready=False, cloud_ready=True)
    def test_explicit_experiment(self):
        self.assertEqual(select_backend(private=False, cloud_allowed=True, experimental=True, cloud_ready=True), 'cloud-experimental')
    def test_no_implicit_cloud(self):
        with self.assertRaises(RuntimeError):
            select_backend(private=False, cloud_allowed=True, local_ready=False, cloud_ready=True)

if __name__ == '__main__':
    unittest.main()
