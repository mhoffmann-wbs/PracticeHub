import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { signIn } from './helpers';

const csv = (name: string, text: string) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });

test('an instructor turns two CSV files into SQL tables and publishes the dataset', async ({ page }) => {
  const github = await fakeGitHub(page, {});
  await signIn(page, SEED.instructor.email, './#/warmups/datasets');
  await expect(page.getByRole('region', { name: 'Grades' })).toContainText('Used by 1 warmup: Python basics warmup');

  await page.getByRole('button', { name: 'New dataset' }).click();
  await page.getByLabel('Title').fill('Pet shop');
  await expect(page.getByLabel('Folder')).toHaveValue('pet-shop');
  await page.locator('input[type=file]').setInputFiles([
    csv('Pets.csv', "name,species,age,owner_id\nRex,dog,3,1\nTom,cat,,2\nO'Malley,cat,7.5,1\n"),
    csv('owners.csv', 'id,name\n1,Ann\n2,Bo\n'),
  ]);
  // As data files first: a preview of each.
  await expect(page.getByRole('region', { name: 'First rows of pets.csv' })).toContainText("O'Malley");
  await page.getByLabel('SQL tables (for SQL and Python warmups)').check();
  await expect(page.getByText('2 tables and views,')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'name text · species text · age double · owner_id bigint' })).toContainText('3 rows');

  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByText('Confirm that you checked the data for personal data.')).toBeVisible();
  await page.getByLabel('I checked the data: no names or other personal data (the repository is public).').check();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.trees[0]!.map((f) => f.path).sort()).toEqual(['content/datasets/pet-shop/dataset.yml', 'content/datasets/pet-shop/pet-shop.sql']);
  expect(github.recorded.blobs).toContain('title: Pet shop\ndump: pet-shop.sql\n');
  expect(github.recorded.blobs.join('\n')).toContain("INSERT INTO `pets` VALUES ('Rex','dog',3,1),('Tom','cat',NULL,2),('O\\'Malley','cat',7.5,1);");
});

test('editing a dataset’s details changes only dataset.yml; a broken dump can’t be published', async ({ page }) => {
  const yml = readFileSync('tests/fixtures/content/datasets/grades/dataset.yml', 'utf8');
  const github = await fakeGitHub(page, { 'content/datasets/grades/dataset.yml': yml });
  await signIn(page, SEED.instructor.email, './#/warmups/datasets/grades/edit');
  await expect(page.getByLabel('Description (optional)')).toHaveValue('Five students and their grades.');
  await expect(page.getByLabel('Folder')).toHaveAttribute('readonly', '');
  await expect(page.getByText('Now: grades.csv. Upload new data to replace them.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete dataset' })).toBeDisabled();

  // Data files can't become a database while a Python warmup reads them.
  await page.locator('input[type=file]').setInputFiles([{ name: 'broken.sql', mimeType: 'application/sql', buffer: Buffer.from('CREATE TABLE `t` (`a` int);\nINSERT INTO `missing` VALUES (1);\n') }]);
  await expect(page.getByText('1 statement fails in SQLite; fix the dump before publishing.').first()).toBeVisible();
  await page.getByLabel('I checked the data: no names or other personal data (the repository is public).').check();
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByText("1 warmup uses this dataset as it is: it can't switch between a database and data files.")).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.reload();
  await page.getByLabel('Description (optional)').fill('Five students, their grades and ages.');
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.trees[0]).toEqual([{ path: 'content/datasets/grades/dataset.yml', sha: 'blob-1' }]);
  expect(github.recorded.blobs[0]).toBe(yml.replace('Five students and their grades.', 'Five students, their grades and ages.'));
});
