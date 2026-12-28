resource "kubernetes_namespace" "tf_lab" {
  metadata { name = "tf-lab" }
}

resource "kubernetes_config_map" "app_config" {
  metadata {
    name      = "my-app-config"
    namespace = kubernetes_namespace.tf_lab.metadata[0].name
  }
  data = {
    APP_VERSION = "v1"
    APP_ENV     = "terraform-local"
    # MySQL은 deploy-lab 네임스페이스에 있으므로 다른 네임스페이스에서는 FQDN으로 접근해야 한다
    DB_HOST = "mysql.deploy-lab.svc.cluster.local"
  }
}

# Secret은 네임스페이스 범위라 tf-lab에서 deploy-lab의 Secret을 직접 참조할 수 없다.
# 비밀번호를 .tf에 적지 않도록 기존 Secret을 읽어 tf-lab으로 복사한다 (값은 tfstate에는 남는다)
data "kubernetes_secret" "deploy_lab_env" {
  metadata {
    name      = "my-app-env"
    namespace = "deploy-lab"
  }
}

resource "kubernetes_secret" "app_env" {
  metadata {
    name      = "my-app-env"
    namespace = kubernetes_namespace.tf_lab.metadata[0].name
  }
  data = data.kubernetes_secret.deploy_lab_env.data
}

resource "kubernetes_deployment" "my_app" {
  metadata {
    name      = "my-app"
    namespace = kubernetes_namespace.tf_lab.metadata[0].name
    labels    = { app = "my-app", managed_by = "terraform" }
  }
  spec {
    replicas = 2
    selector { match_labels = { app = "my-app" } }
    template {
      metadata { labels = { app = "my-app" } }
      spec {
        container {
          name              = "my-app"
          image             = "my-app:v1"
          image_pull_policy = "IfNotPresent"
          port { container_port = 8080 }
          env_from {
            config_map_ref { name = kubernetes_config_map.app_config.metadata[0].name }
          }
          env_from {
            secret_ref { name = kubernetes_secret.app_env.metadata[0].name }
          }
          readiness_probe {
            http_get {
              path = "/actuator/health"
              port = 8080
            }
            initial_delay_seconds = 10
            period_seconds        = 5
          }
        }
      }
    }
  }
}

resource "kubernetes_service" "my_app_svc" {
  metadata {
    name      = "my-app-svc"
    namespace = kubernetes_namespace.tf_lab.metadata[0].name
  }
  spec {
    type     = "ClusterIP"
    selector = { app = "my-app" }
    port {
      name        = "http"
      port        = 80
      target_port = 8080
    }
  }
}

resource "kubernetes_ingress_v1" "my_app_ingress" {
  metadata {
    name      = "my-app-ingress"
    namespace = kubernetes_namespace.tf_lab.metadata[0].name
  }
  spec {
    ingress_class_name = "nginx"
    rule {
      host = "tf.localhost"
      http {
        path {
          path      = "/"
          path_type = "Prefix"
          backend {
            service {
              name = kubernetes_service.my_app_svc.metadata[0].name
              port { number = 80 }
            }
          }
        }
      }
    }
  }
}