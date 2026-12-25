const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const User = require("../models/userModel");
const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const Activity = require("../models/activityModel");

test("all Mongoose schemas enable timestamps as schema option and not a field", () => {
  for (const Model of [User, Repository, Issue, Activity]) {
    assert.equal(Model.schema.options.timestamps, true);
    assert.equal(Model.schema.path("timestamps"), undefined);
  }
});

test("User schema hides password by default and validates required fields", () => {
  assert.equal(User.schema.path("password").options.select, false);

  const invalid = new User({ username: "ab", email: "a@b.com" });
  const err = invalid.validateSync();
  assert.ok(err.errors.username);
  assert.ok(err.errors.password);
});

test("Repository defaults visibility to true, starsCount to 0, and scopes unique name per owner", () => {
  const repo = new Repository({
    name: "demo-repo",
    owner: new mongoose.Types.ObjectId(),
  });
  assert.equal(repo.validateSync(), undefined);
  assert.equal(repo.visibility, true);
  assert.equal(repo.starsCount, 0);

  const indexes = Repository.schema.indexes();
  const hasCompoundOwnerNameUnique = indexes.some(
    ([fields, opts]) => fields.owner === 1 && fields.name === 1 && opts?.unique === true
  );
  assert.equal(hasCompoundOwnerNameUnique, true);
  assert.equal(Repository.schema.path("name").options.unique, undefined);
});

test("Issue schema enforces status enum", () => {
  const bad = new Issue({
    title: "Bug",
    description: "Details",
    status: "invalid-status",
    repository: new mongoose.Types.ObjectId(),
    author: new mongoose.Types.ObjectId(),
  });
  assert.ok(bad.validateSync().errors.status);
});
