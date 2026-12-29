# Putting it on Kaggle

1. Run `python sleep/features.py path/to/sleep-accel nights.csv`.
2. On Kaggle, choose **Create**, then **New Dataset**, and add `nights.csv`. Use the title, description and license from `about-the-data.md`.
3. Open the dataset, choose **New Notebook**, then **File**, **Import Notebook**, and add `notebook.ipynb`. Choose **Save Version**, then **Save & Run All**.
4. When it finishes, make both of them public.

`notebook.ipynb` is built from `../train.py` by `make_notebook.py`. Change the code there, not in the notebook.
