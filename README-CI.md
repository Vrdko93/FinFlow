# FinFlow Milestone 4 — Windows Jenkins CI

Copy the contents of this overlay into the existing Git repository. Do not replace the development .env or base Compose file. Requires Docker Compose 2.24.4+, Java 21, Maven, Git for Windows at its default path, Python, Docker Desktop, Jenkins Pipeline and Credentials Binding. Use one trusted job and one built-in executor. CI uses ports 18080/18081; ensure they are free. The CI Keycloak issuer deliberately remains localhost:8080 because existing Java validators expect it; the smoke test contacts the CI instance at 18080.

Before committing, run `mvn -B spotless:apply` in each of the five service directories and commit the resulting formatting changes. The CI gate checks rather than modifies formatting. `verify` runs any existing Maven tests; the baseline contains no JUnit tests. The existing smoke script is the integration suite.

Create a Jenkins Pipeline job named finflow-ci, choose Pipeline script from SCM, Git, your GitHub URL, github-credentials, branch */main, script path Jenkinsfile. Save and Build Now. The Jenkinsfile polls SCM every five minutes after its first run. Docker Hub credential ID is dockerhub-credentials. The credential username must own the five finflow-* repositories. Publishing is limited to main and tags each image with the short commit SHA and build number; pushes are not atomic across images.

Trivy runs in a container using a saved image archive, not the Docker socket. The default scanner tag is 0.65.0 (not live-verified); review/update to an approved supported release before production use. The gate blocks HIGH/CRITICAL findings, including unfixed findings, or scanner failures. Do not bypass findings merely to get a green build. Only the five custom images are scanned. CI reports are archived; keep Jenkins access restricted. The scanner cache volume is retained.

The job generates a fresh .env in the Jenkins checkout, uses a distinct Compose project per build, removes its containers/volumes/images, and deletes its .env in post processing. Never point the job at your development directory. If cleanup fails, inspect the project name in the build log and remove only that CI project. Do not run docker system prune or remove development volumes. The fixed CI ports and build-number namespace assume a single FinFlow CI job on this machine.

This overlay was checked against Milestone 3.1 and Bash syntax checked. Jenkins, Docker, Maven, PowerShell and Trivy were not available for execution in the authoring environment. First-run verification is required.
