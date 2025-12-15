CREATE DATABASE  IF NOT EXISTS `caju_hub` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `caju_hub`;
-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: localhost    Database: caju_hub
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `reservas`
--

DROP TABLE IF EXISTS `reservas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reservas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_usuario` int NOT NULL,
  `id_sala` int NOT NULL,
  `data_inicio` datetime NOT NULL,
  `data_fim` datetime NOT NULL,
  `status_reserva` enum('confirmada','cancelada') DEFAULT 'confirmada',
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `cpf` varchar(20) DEFAULT NULL,
  `telefone` varchar(20) DEFAULT NULL,
  `nome_responsavel` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `id_usuario` (`id_usuario`),
  KEY `id_sala` (`id_sala`),
  CONSTRAINT `reservas_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `reservas_ibfk_2` FOREIGN KEY (`id_sala`) REFERENCES `salas` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservas`
--

LOCK TABLES `reservas` WRITE;
/*!40000 ALTER TABLE `reservas` DISABLE KEYS */;
INSERT INTO `reservas` VALUES (1,2,1,'2025-12-25 19:10:00','2025-12-25 20:11:00','confirmada','2025-12-15 19:07:53','088.383.478-90','(79) 98156-0098',NULL),(2,2,1,'2025-12-25 21:03:00','2025-12-25 22:00:00','confirmada','2025-12-15 21:58:31','088.383.478-90','(79) 98156-0098','SANDRIELLY BARBOZA ALMEIDA SANTOS'),(3,2,1,'2025-12-22 08:00:00','2025-12-22 11:00:00','confirmada','2025-12-15 22:03:36','088.383.478-90','(79) 98156-0098','SANDRIELLY BARBOZA ALMEIDA SANTOS'),(4,2,1,'2025-12-20 20:25:00','2025-12-20 23:25:00','cancelada','2025-12-15 22:22:57','099.206.543-98','(79) 99923-2521','Paula Pereira Silva');
/*!40000 ALTER TABLE `reservas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `salas`
--

DROP TABLE IF EXISTS `salas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `salas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `capacidade` int NOT NULL,
  `preco_hora` decimal(10,2) DEFAULT '0.00',
  `descricao` text,
  `tipo` enum('auditorio','laboratorio','coworking','reuniao') NOT NULL,
  `imagem_url` varchar(255) DEFAULT NULL,
  `status_sala` enum('ativa','manutencao') DEFAULT 'ativa',
  `foto` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `salas`
--

LOCK TABLES `salas` WRITE;
/*!40000 ALTER TABLE `salas` DISABLE KEYS */;
INSERT INTO `salas` VALUES (1,'Auditório Inovação',100,110.00,'Projetor 4K e som surround.','auditorio',NULL,'ativa','sala-1765826198844-581146188.webp'),(2,'Lab de Robótica',20,200.00,'Equipado com bancadas Arduino.','laboratorio',NULL,'ativa','sala-1765826090285-405122363.png'),(3,'Auditório Principal',100,300.00,'Projetor 4K, som surround e cadeiras estofadas.','auditorio',NULL,'ativa','sala-1765826098544-503400.jpg'),(4,'Laboratório de Inovação',20,50.00,'Bancadas de eletrônica e impressoras 3D.','laboratorio',NULL,'ativa','sala-1765826107546-238466186.jpg'),(5,'Sala de Reunião B',8,75.00,'Mesa oval, TV para conferência e quadro branco.','reuniao',NULL,'ativa','sala-1765826114967-152615083.webp');
/*!40000 ALTER TABLE `salas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `senha` varchar(255) NOT NULL,
  `tipo_usuario` enum('admin','comum') DEFAULT 'comum',
  `data_cadastro` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (1,'Administrador','admin@cajuhub.com','$2b$10$YQoo3FPbuDpD8gYtiGRXFurdX.uj8ENlFXjWtszJMmwwQ5Lc2cfaK','admin','2025-12-15 16:45:57'),(2,'SANDRIELLY BARBOZA ALMEIDA SANTOS','sandriellybarboza99@gmail.com','$2b$10$uguvaQ3k1D6l8/3kaO9RkepuhOGOtqMQx7.CPUuevO5cyaV4yAIse','comum','2025-12-15 19:07:11');
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'caju_hub'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-15 19:43:51
