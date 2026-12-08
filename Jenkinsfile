pipeline {
    agent any
    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        timeout(time: 90, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '15'))
    }
    triggers { pollSCM('H/5 * * * *') }
    environment {
        COMPOSE_PROJECT_NAME = "finflow-ci-${env.BUILD_NUMBER}"
        COMPOSE_FILE = 'docker-compose.yml;docker-compose.ci.yml'
        FINFLOW_API_URL = 'http://localhost:18081'
        FINFLOW_IDENTITY_URL = 'http://localhost:18080'
    }
    stages {
        stage('Checkout') {
            steps {
                deleteDir()
                checkout scm
                bat 'git rev-parse HEAD'
            }
        }
        stage('Format and Maven verify') {
            steps {
                script {
                    for (service in ['gateway', 'financial-core', 'transfer', 'fraud', 'notification']) {
                        dir("services/${service}") {
                            bat 'mvn -B spotless:check verify'
                        }
                    }
                }
            }
        }
        stage('Build images') {
            steps {
                bat '"C:\\Program Files\\Git\\bin\\bash.exe" scripts/init-env.sh'
                bat 'docker compose build'
            }
        }
        stage('Integration tests') {
            steps {
                bat 'docker compose up -d --no-build'
                bat '"C:\\Program Files\\Git\\bin\\bash.exe" scripts/smoke-test.sh'
            }
        }

        stage('Publish images') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USERNAME',
                        passwordVariable: 'DOCKERHUB_TOKEN'
                    )
                ]) {
                    script {
                        try {
                            bat '''
                                @echo off
                                echo %DOCKERHUB_TOKEN%| docker login --username "%DOCKERHUB_USERNAME%" --password-stdin
                            '''

                            powershell '.\\scripts\\ci\\publish.ps1'
                        } finally {
                            bat(
                                returnStatus: true,
                                script: 'docker logout'
                            )
                        }
                    }
                }
            }
        }

    }
    post {
        always {
            script {
                try {
                    if (fileExists('.env')) {
                        bat 'if not exist ci-reports mkdir ci-reports'
                        bat(returnStatus: true, script: 'docker compose logs --no-color > ci-reports\\compose.log 2>&1')
                        int cleanup = bat(returnStatus: true, script: 'docker compose down --volumes --remove-orphans')
                        for (service in ['gateway', 'financial-core', 'transfer', 'fraud', 'notification']) {
                            bat(returnStatus: true, script: "docker image rm ${env.COMPOSE_PROJECT_NAME}-${service}:ci")
                        }
                        if (cleanup != 0) { unstable('CI Compose cleanup failed; inspect the build log') }
                    }
                    junit testResults: 'services/**/target/surefire-reports/*.xml', allowEmptyResults: true
                    archiveArtifacts artifacts: 'ci-reports/*.log', allowEmptyArchive: true
                } finally {
                    bat(returnStatus: true, script: 'if exist .env del /f /q .env')
                }
            }
        }
    }
}
