resource "kubernetes_namespace" "this" {
  metadata { name = var.namespace }
}

resource "kubernetes_config_map" "this" {
  metadata {
    name      = "${var.app_name}-config"
    namespace = kubernetes_namespace.this.metadata[0].name
  }
  data = {
    APP_VERSION = var.app_version
    APP_ENV     = var.namespace
    # MySQL은 deploy-lab 네임스페이스에 있으므로 다른 네임스페이스에서는 FQDN으로 접근해야 한다
    DB_HOST = "mysql.deploy-lab.svc.cluster.local"
  }
}

# Secret은 네임스페이스 범위라 deploy-lab의 Secret을 직접 참조할 수 없다.
# 비밀번호를 .tf에 적지 않도록 기존 Secret을 읽어 복사한다 (값은 tfstate에는 남는다)
data "kubernetes_secret" "deploy_lab_env" {
  metadata {
    name      = "my-app-env"
    namespace = "deploy-lab"
  }
}

resource "kubernetes_secret" "this" {
  metadata {
    name      = "${var.app_name}-env"
    namespace = kubernetes_namespace.this.metadata[0].name
  }
  data = data.kubernetes_secret.deploy_lab_env.data
}

resource "kubernetes_deployment" "this" {
  metadata {
    name      = var.app_name
    namespace = kubernetes_namespace.this.metadata[0].name
    labels    = { app = var.app_name, managed_by = "terraform-module" }
  }
  spec {
    replicas = var.replicas
    selector { match_labels = { app = var.app_name } }
    template {
      metadata { labels = { app = var.app_name } }
      spec {
        container {
          name              = var.app_name
          image             = var.image
          image_pull_policy = "IfNotPresent"
          port { container_port = 8080 }
          env_from {
            config_map_ref { name = kubernetes_config_map.this.metadata[0].name }
          }
          env_from {
            secret_ref { name = kubernetes_secret.this.metadata[0].name }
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

resource "kubernetes_service" "this" {
  metadata {
    name      = "${var.app_name}-svc"
    namespace = kubernetes_namespace.this.metadata[0].name
  }
  spec {
    type     = "ClusterIP"
    selector = { app = var.app_name }
    port {
      port        = 80
      target_port = 8080
    }
  }
}

resource "kubernetes_ingress_v1" "this" {
  metadata {
    name      = "${var.app_name}-ingress"
    namespace = kubernetes_namespace.this.metadata[0].name
  }
  spec {
    ingress_class_name = "nginx"
    rule {
      host = var.ingress_host
      http {
        path {
          path      = "/"
          path_type = "Prefix"
          backend {
            service {
              name = kubernetes_service.this.metadata[0].name
              port { number = 80 }
            }
          }
        }
      }
    }
  }
}
